import { calcMoney } from './money'
import { getReminders } from './reminders'
import type { Db, Stage } from './types'

type StageKey = 'quote' | 'accepted' | 'won' | 'paid'

export interface DashboardStats {
  openValue: number
  expectedProfit: number
  pendingCount: number
  pendingValue: number
  collectedThisYear: number
  dueSoonCustomers: number
  valueByStage: Record<StageKey, number>
  lostByReason: { reason: string; count: number }[]
  competitorStats: { competitorId: string; name: string; encountered: number; lostTo: number }[]
}

const OPEN: Stage[] = ['quote', 'accepted', 'won']

export function customerTotals(db: Db, customerId: string): { dealCount: number; totalValue: number } {
  const deals = db.deals.filter((d) => d.customerId === customerId && d.stage !== 'lost')
  return { dealCount: deals.length, totalValue: deals.reduce((a, d) => a + calcMoney(d).value, 0) }
}

export function calcDashboard(db: Db, today: string): DashboardStats {
  const year = today.slice(0, 4)
  const valueByStage: Record<StageKey, number> = { quote: 0, accepted: 0, won: 0, paid: 0 }
  let openValue = 0
  let expectedProfit = 0
  let pendingCount = 0
  let pendingValue = 0
  let collectedThisYear = 0
  const lost = new Map<string, number>()

  for (const d of db.deals) {
    const m = calcMoney(d)
    if (d.stage !== 'lost') valueByStage[d.stage] += m.value
    if (OPEN.includes(d.stage)) {
      openValue += m.value
      expectedProfit += m.profit
    }
    if (d.stage === 'quote' && d.approval.status === 'pending') {
      pendingCount++
      pendingValue += m.value
    }
    if (d.stage === 'paid' && d.checkupDate.startsWith(year)) collectedThisYear += m.value
    if (d.stage === 'lost') lost.set(d.lostReason ?? 'ไม่ระบุ', (lost.get(d.lostReason ?? 'ไม่ระบุ') ?? 0) + 1)
  }

  return {
    openValue,
    expectedProfit,
    pendingCount,
    pendingValue,
    collectedThisYear,
    dueSoonCustomers: getReminders(db.deals, today).length,
    valueByStage,
    lostByReason: [...lost].map(([reason, count]) => ({ reason, count })).sort((a, b) => b.count - a.count),
    competitorStats: db.competitors.map((c) => ({
      competitorId: c.id,
      name: c.name,
      encountered: db.deals.filter((d) => d.competitorIds.includes(c.id)).length,
      lostTo: db.deals.filter((d) => d.stage === 'lost' && d.winnerCompetitorId === c.id).length,
    })),
  }
}
