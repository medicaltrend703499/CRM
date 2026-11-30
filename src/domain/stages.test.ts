import { canMove, isPriceLocked, moveDeal, STAGES } from './stages'
import { line, makeDeal } from './testUtils'

const ctx = { nowIso: '2026-11-30', role: 'sales' as const, thresholdPct: 20 }
const pending = () => makeDeal({ approval: { status: 'pending' } })

describe('canMove', () => {
  it('blocks pending leaving quote but allows lost', () => {
    const r = canMove(pending(), 'accepted')
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.reason.length).toBeGreaterThan(0)
    expect(canMove(pending(), 'lost').ok).toBe(true)
  })
  it('blocks rejected leaving quote', () => {
    expect(canMove(makeDeal({ approval: { status: 'rejected' } }), 'won').ok).toBe(false)
  })
  it('a lost deal that is still pending cannot jump to won, but can go back to quote', () => {
    const d = makeDeal({ stage: 'lost', lostReason: 'x', approval: { status: 'pending' } })
    expect(canMove(d, 'won').ok).toBe(false)
    expect(canMove(d, 'quote').ok).toBe(true)
  })
  it('same stage is not a move',() => expect(canMove(makeDeal(), 'quote').ok).toBe(false))
  it('blocks paid when checkupDate is empty', () => {
    expect(canMove(makeDeal({ stage: 'won', checkupDate: '' }), 'paid').ok).toBe(false)
  })
})

describe('moveDeal', () => {
  it('throws without a lost reason and leaves the original untouched', () => {
    const d = makeDeal()
    expect(() => moveDeal(d, 'lost', ctx)).toThrow()
    expect(d.stage).toBe('quote')
  })
  it('throws when blocked', () => {
    expect(() => moveDeal(pending(), 'accepted', ctx)).toThrow()
  })
  it('throws to paid without checkupDate', () => {
    expect(() => moveDeal(makeDeal({ stage: 'won', checkupDate: '' }), 'paid', ctx)).toThrow()
  })
  it('paid sets nextCheckupDate = checkupDate + recallMonths', () => {
    const d = moveDeal(makeDeal({ stage: 'won', checkupDate: '2026-03-10' }), 'paid', ctx)
    expect(d.nextCheckupDate).toBe('2027-03-10')
    expect(d.history.at(-1)).toMatchObject({ from: 'won', to: 'paid', role: 'sales' })
  })
  it('leaving paid clears nextCheckupDate and reminderDismissed', () => {
    const d = moveDeal(makeDeal({ stage: 'paid', nextCheckupDate: '2027-03-10', reminderDismissed: true }), 'won', ctx)
    expect(d.nextCheckupDate).toBeUndefined()
    expect(d.reminderDismissed).toBeUndefined()
  })
  it('going to lost stores the reason; leaving lost clears it but keeps history', () => {
    const lost = moveDeal(makeDeal(), 'lost', { ...ctx, lost: { reason: 'ราคาสูงกว่า', winnerCompetitorId: 'x' } })
    expect(lost.lostReason).toBe('ราคาสูงกว่า')
    const back = moveDeal(lost, 'quote', ctx)
    expect(back.lostReason).toBeUndefined()
    expect(back.winnerCompetitorId).toBeUndefined()
    expect(back.history.length).toBe(2)
  })
  it('lost -> quote recomputes approval to pending when profit is low', () => {
    const lowDeal = makeDeal({ stage: 'lost', lostReason: 'x', lines: [line({ price: 1000, cost: 900 })] })
    expect(moveDeal(lowDeal, 'quote', ctx).approval.status).toBe('pending')
  })
})

describe('isPriceLocked', () => {
  it('is true for every stage except quote', () => {
    for (const s of STAGES) expect(isPriceLocked(makeDeal({ stage: s }))).toBe(s !== 'quote')
  })
})
