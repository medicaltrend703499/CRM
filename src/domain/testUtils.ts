import type { Deal, DealLine } from './types'

export function line(p: Partial<DealLine> = {}): DealLine {
  return {
    checkItemId: 'i1',
    name: 'ตรวจ',
    qty: 1,
    qtyOverridden: false,
    listPrice: 100,
    price: 100,
    cost: 50,
    ...p,
  }
}

export function makeDeal(p: Partial<Deal> = {}): Deal {
  return {
    id: 'd1',
    customerId: 'c1',
    title: 'ดีลทดสอบ',
    stage: 'quote',
    checkupDate: '2026-03-10',
    headcount: 10,
    salesRep: 'สมชาย',
    lines: [line()],
    discount: 0,
    approval: { status: 'none' },
    competitorIds: [],
    recallMonths: 12,
    history: [],
    createdAt: '2026-01-01',
    updatedAt: '2026-01-01',
    ...p,
  }
}
