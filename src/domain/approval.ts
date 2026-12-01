import { calcMoney, priceSignature } from './money'
import type { Approval, Deal } from './types'

/** requireAll: every quote needs an executive decision, whatever its profit. */
export function computeApproval(deal: Deal, thresholdPct: number, requireAll = false): Approval {
  if (deal.lines.length === 0) return { status: 'none' }
  if (!requireAll && calcMoney(deal).profitPct >= thresholdPct) return { status: 'none' }
  const a = deal.approval
  if ((a.status === 'approved' || a.status === 'rejected') && a.signature === priceSignature(deal)) return a
  return { status: 'pending' }
}

export function decide(
  deal: Deal,
  decision: 'approved' | 'rejected',
  by: string,
  note: string | undefined,
  nowIso: string,
): Deal {
  return {
    ...deal,
    approval: { status: decision, by, at: nowIso, note, signature: priceSignature(deal) },
    history: [
      ...deal.history,
      { at: nowIso, action: decision === 'approved' ? 'อนุมัติราคา' : 'ไม่อนุมัติราคา', role: 'exec' },
    ],
  }
}

export function recomputeQuoteDeals(deals: Deal[], thresholdPct: number, requireAll = false): Deal[] {
  return deals.map((d) => (d.stage === 'quote' ? { ...d, approval: computeApproval(d, thresholdPct, requireAll) } : d))
}
