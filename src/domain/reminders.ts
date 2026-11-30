import { daysBetween } from './dates'
import type { CheckItem, Deal } from './types'

export interface Reminder {
  customerId: string
  dealId: string
  dueDate: string
  daysLeft: number
  overdue: boolean
}

/** Latest paid deal (by checkupDate) of each customer. */
function latestPaidByCustomer(deals: Deal[]): Deal[] {
  const best = new Map<string, Deal>()
  for (const d of deals) {
    if (d.stage !== 'paid') continue
    const cur = best.get(d.customerId)
    if (!cur || d.checkupDate > cur.checkupDate) best.set(d.customerId, d)
  }
  return [...best.values()]
}

export function getReminders(deals: Deal[], todayIso: string): Reminder[] {
  const hasNextRound = new Set(deals.map((d) => d.previousDealId).filter(Boolean))
  const out: Reminder[] = []
  for (const d of latestPaidByCustomer(deals)) {
    if (d.reminderDismissed || !d.nextCheckupDate || hasNextRound.has(d.id)) continue
    const daysLeft = daysBetween(todayIso, d.nextCheckupDate)
    if (daysLeft > 30) continue
    out.push({ customerId: d.customerId, dealId: d.id, dueDate: d.nextCheckupDate, daysLeft, overdue: daysLeft < 0 })
  }
  return out.sort((a, b) => a.dueDate.localeCompare(b.dueDate))
}

export function nextCheckupFor(customerId: string, deals: Deal[]): string | undefined {
  return latestPaidByCustomer(deals.filter((d) => d.customerId === customerId))[0]?.nextCheckupDate
}

export function buildNextRoundDeal(prev: Deal, checkItems: CheckItem[], nowIso: string, newId: string): Deal {
  const lines = prev.lines.map((l) => {
    const item = checkItems.find((i) => i.id === l.checkItemId)
    return item && item.active ? { ...l, name: item.name, listPrice: item.price, price: item.price, cost: item.cost } : { ...l }
  })
  return {
    id: newId,
    customerId: prev.customerId,
    title: prev.title,
    stage: 'quote',
    checkupDate: prev.nextCheckupDate ?? '',
    headcount: prev.headcount,
    salesRep: prev.salesRep,
    lines,
    previousDealId: prev.id,
    discount: 0,
    approval: { status: 'none' },
    competitorIds: [],
    recallMonths: prev.recallMonths,
    history: [{ at: nowIso, action: 'สร้างดีลรอบใหม่', role: 'sales' }],
    createdAt: nowIso,
    updatedAt: nowIso,
  }
}
