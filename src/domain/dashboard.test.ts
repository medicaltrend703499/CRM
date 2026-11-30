import { calcDashboard, customerTotals } from './dashboard'
import { calcMoney } from './money'
import { buildSeed } from './seed'
import { line, makeDeal } from './testUtils'
import type { Db } from './types'

const TODAY = '2026-11-30'
const one = (price: number, cost: number) => [line({ qty: 1, price, cost, listPrice: price })]

const db: Db = {
  version: 1,
  customers: [],
  checkItems: [],
  competitors: [
    { id: 'x1', name: 'A' },
    { id: 'x2', name: 'B' },
  ],
  settings: { approvalThresholdPct: 20, lostReasons: [], salesReps: [] },
  users: [],
  deals: [
    makeDeal({ id: 'q', customerId: 'c2', stage: 'quote', lines: one(6000, 4000), approval: { status: 'pending' } }),
    makeDeal({ id: 'w', customerId: 'c1', stage: 'won', lines: one(1000, 600) }),
    makeDeal({ id: 'p1', customerId: 'c1', stage: 'paid', checkupDate: '2026-05-01', nextCheckupDate: '2026-12-10', lines: one(3000, 1000) }),
    makeDeal({ id: 'p0', customerId: 'c1', stage: 'paid', checkupDate: '2025-05-01', nextCheckupDate: '2026-05-01', lines: one(5000, 2000) }),
    makeDeal({ id: 'l', customerId: 'c2', stage: 'lost', lines: one(900, 500), lostReason: 'ราคาสูงกว่า', winnerCompetitorId: 'x1', competitorIds: ['x1', 'x2'] }),
  ],
}

describe('calcDashboard', () => {
  const s = calcDashboard(db, TODAY)
  it('open value and expected profit cover quote+accepted+won', () => {
    expect(s.openValue).toBe(7000)
    expect(s.expectedProfit).toBe(2000 + 400)
  })
  it('counts pending approvals', () => {
    expect(s.pendingCount).toBe(1)
    expect(s.pendingValue).toBe(6000)
  })
  it('pending approvals ignore deals that are no longer in quote', () => {
    const lostPending = makeDeal({ id: 'lp', stage: 'lost', lostReason: 'x', approval: { status: 'pending' }, lines: one(500, 100) })
    expect(calcDashboard({ ...db, deals: [...db.deals, lostPending] }, TODAY).pendingCount).toBe(1)
  })
  it('collected counts only paid deals checked up this year', () => {
    expect(s.collectedThisYear).toBe(3000)
  })
  it('due-soon counts customers via reminders', () => expect(s.dueSoonCustomers).toBe(1))
  it('value by stage is per stage', () => {
    expect(s.valueByStage).toEqual({ quote: 6000, accepted: 0, won: 1000, paid: 8000 })
  })
  it('lost reasons and competitors', () => {
    expect(s.lostByReason).toEqual([{ reason: 'ราคาสูงกว่า', count: 1 }])
    expect(s.competitorStats.find((c) => c.competitorId === 'x1')).toMatchObject({ encountered: 1, lostTo: 1 })
    expect(s.competitorStats.find((c) => c.competitorId === 'x2')).toMatchObject({ encountered: 1, lostTo: 0 })
  })
})

describe('customerTotals', () => {
  it('ignores lost deals', () => {
    expect(customerTotals(db, 'c2')).toEqual({ dealCount: 1, totalValue: 6000 })
  })
})

describe('consistency on the seed', () => {
  it('stage values add up to the sum of every non-lost deal', () => {
    const seed = buildSeed(TODAY)
    const total = seed.deals.filter((d) => d.stage !== 'lost').reduce((a, d) => a + calcMoney(d).value, 0)
    const s = calcDashboard(seed, TODAY)
    expect(Object.values(s.valueByStage).reduce((a, b) => a + b, 0)).toBe(total)
    const perCustomer = seed.customers.reduce((a, c) => a + customerTotals(seed, c.id).totalValue, 0)
    expect(perCustomer).toBe(total)
  })
})
