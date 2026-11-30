import { buildNextRoundDeal, getReminders, nextCheckupFor } from './reminders'
import { line, makeDeal } from './testUtils'

const TODAY = '2026-11-30'
const paid = (p = {}) => makeDeal({ stage: 'paid', checkupDate: '2025-12-15', nextCheckupDate: '2026-12-15', ...p })

describe('getReminders', () => {
  it('includes a due date 15 days away', () => {
    const r = getReminders([paid()], TODAY)
    expect(r).toHaveLength(1)
    expect(r[0]).toMatchObject({ daysLeft: 15, overdue: false, dueDate: '2026-12-15' })
  })
  it('marks overdue', () => {
    const r = getReminders([paid({ nextCheckupDate: '2026-11-20' })], TODAY)
    expect(r[0]).toMatchObject({ daysLeft: -10, overdue: true })
  })
  it('excludes beyond 30 days', () => {
    expect(getReminders([paid({ nextCheckupDate: '2027-01-15' })], TODAY)).toHaveLength(0)
  })
  it('uses only the latest paid deal per customer', () => {
    const old = paid({ id: 'old', checkupDate: '2024-12-01', nextCheckupDate: '2025-12-01' })
    const r = getReminders([old, paid({ id: 'new' })], TODAY)
    expect(r.map((x) => x.dealId)).toEqual(['new'])
  })
  it('skips a deal that already has a next-round deal', () => {
    const next = makeDeal({ id: 'n', previousDealId: 'd1' })
    expect(getReminders([paid(), next], TODAY)).toHaveLength(0)
  })
  it('skips dismissed reminders', () => {
    expect(getReminders([paid({ reminderDismissed: true })], TODAY)).toHaveLength(0)
  })
})

describe('nextCheckupFor', () => {
  it('returns the latest paid deal date, even when dismissed', () => {
    expect(nextCheckupFor('c1', [paid({ reminderDismissed: true })])).toBe('2026-12-15')
    expect(nextCheckupFor('zzz', [paid()])).toBeUndefined()
  })
})

describe('buildNextRoundDeal', () => {
  it('uses current catalogue prices, keeps old price for inactive items', () => {
    const prev = paid({
      lines: [
        line({ checkItemId: 'i1', price: 80, cost: 40, qty: 10 }),
        line({ checkItemId: 'i2', price: 70, cost: 30, qty: 5, qtyOverridden: true }),
      ],
    })
    const items = [
      { id: 'i1', name: 'ตรวจ 1', category: 'x', price: 120, cost: 60, active: true },
      { id: 'i2', name: 'ตรวจ 2', category: 'x', price: 999, cost: 999, active: false },
    ]
    const d = buildNextRoundDeal(prev, items, '2026-11-30', 'new1')
    expect(d).toMatchObject({ id: 'new1', stage: 'quote', previousDealId: 'd1', checkupDate: '2026-12-15', discount: 0 })
    expect(d.lines[0]).toMatchObject({ price: 120, cost: 60, listPrice: 120, qty: 10 })
    expect(d.lines[1]).toMatchObject({ price: 70, cost: 30, qty: 5, qtyOverridden: true })
  })
})
