import { computeApproval, decide, recomputeQuoteDeals } from './approval'
import { priceSignature } from './money'
import { line, makeDeal } from './testUtils'

const low = (p = {}) => makeDeal({ lines: [line({ qty: 1, price: 1000, cost: 850 })], ...p }) // 15%
const high = (p = {}) => makeDeal({ lines: [line({ qty: 1, price: 1000, cost: 700 })], ...p }) // 30%

describe('computeApproval', () => {
  it('requireAll: pending even when profit is above the threshold', () => {
    expect(computeApproval(high(), 20, true).status).toBe('pending')
    expect(computeApproval(makeDeal({ lines: [] }), 20, true).status).toBe('none')
  })
  it('pending below threshold', () => expect(computeApproval(low(), 20).status).toBe('pending'))
  it('none at exactly the threshold', () => {
    const d = makeDeal({ lines: [line({ qty: 1, price: 1000, cost: 800 })] })
    expect(computeApproval(d, 20).status).toBe('none')
  })
  it('none when there are no lines', () => {
    expect(computeApproval(makeDeal({ lines: [] }), 20).status).toBe('none')
  })
  it('keeps approved when price is unchanged', () => {
    const d = low()
    d.approval = { status: 'approved', signature: priceSignature(d) }
    expect(computeApproval(d, 20).status).toBe('approved')
  })
  it('approved then price edited, still low -> pending', () => {
    const d = low()
    d.approval = { status: 'approved', signature: priceSignature(d) }
    d.lines = [line({ qty: 1, price: 990, cost: 850 })]
    expect(computeApproval(d, 20).status).toBe('pending')
  })
  it('approved then price edited above threshold -> none', () => {
    const d = low()
    d.approval = { status: 'approved', signature: priceSignature(d) }
    d.lines = [line({ qty: 1, price: 1000, cost: 700 })]
    expect(computeApproval(d, 20).status).toBe('none')
  })
  it('rejected stays rejected without a price change', () => {
    const d = low()
    d.approval = { status: 'rejected', signature: priceSignature(d) }
    expect(computeApproval(d, 20).status).toBe('rejected')
  })
  it('rejected + price edited still low -> pending', () => {
    const d = low()
    d.approval = { status: 'rejected', signature: priceSignature(d) }
    d.lines = [line({ qty: 1, price: 990, cost: 850 })]
    expect(computeApproval(d, 20).status).toBe('pending')
  })
  it('rejected + price edited above threshold -> none', () => {
    const d = low()
    d.approval = { status: 'rejected', signature: priceSignature(d) }
    d.lines = [line({ qty: 1, price: 1000, cost: 700 })]
    expect(computeApproval(d, 20).status).toBe('none')
  })
})

describe('decide', () => {
  it('records decision, signature and history', () => {
    const d = decide(low(), 'approved', 'ผู้บริหาร', 'ok', '2026-11-30')
    expect(d.approval).toMatchObject({ status: 'approved', by: 'ผู้บริหาร', note: 'ok', signature: priceSignature(d) })
    expect(d.history.length).toBe(1)
  })
})

describe('recomputeQuoteDeals', () => {
  it('only touches quote-stage deals', () => {
    const q = low({ id: 'q' })
    const a = low({ id: 'a', stage: 'accepted' as const })
    const out = recomputeQuoteDeals([q, a], 20)
    expect(out.find((d) => d.id === 'q')!.approval.status).toBe('pending')
    expect(out.find((d) => d.id === 'a')!.approval.status).toBe('none')
    expect(high().approval.status).toBe('none')
  })
})
