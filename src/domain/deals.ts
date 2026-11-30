import type { Deal } from './types'

export function buildDraftDeal(customerId: string, id: string, nowIso: string, salesRep: string): Deal {
  return {
    id,
    customerId,
    title: 'ดีลใหม่',
    stage: 'quote',
    checkupDate: '',
    headcount: 1,
    salesRep,
    lines: [],
    discount: 0,
    approval: { status: 'none' },
    competitorIds: [],
    recallMonths: 12,
    history: [{ at: nowIso, action: 'สร้างดีล', role: 'sales' }],
    createdAt: nowIso,
    updatedAt: nowIso,
  }
}
