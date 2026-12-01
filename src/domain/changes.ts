import { formatBaht } from './format'
import type { Deal } from './types'

/** Human-readable list of price-relevant edits between two versions of a quote (empty when nothing changed). */
export function describePriceChanges(prev: Deal, next: Deal): string[] {
  const out: string[] = []
  const headcountChanged = prev.headcount !== next.headcount
  if (headcountChanged) out.push(`จำนวนผู้เข้าตรวจ ${prev.headcount} → ${next.headcount} คน`)
  for (const n of next.lines) {
    const p = prev.lines.find((l) => l.checkItemId === n.checkItemId)
    if (!p) {
      out.push(`เพิ่มรายการ ${n.name}`)
      continue
    }
    // changing the headcount re-syncs line quantities; that is already covered by the headcount entry
    if (p.qty !== n.qty && !(headcountChanged && !n.qtyOverridden)) out.push(`จำนวน ${n.name} ${p.qty} → ${n.qty}`)
    if (p.price !== n.price) out.push(`ราคา ${n.name} ${formatBaht(p.price)} → ${formatBaht(n.price)}`)
  }
  for (const p of prev.lines) {
    if (!next.lines.some((l) => l.checkItemId === p.checkItemId)) out.push(`ลบรายการ ${p.name}`)
  }
  if ((prev.discount || 0) !== (next.discount || 0)) out.push(`ส่วนลด ${formatBaht(prev.discount || 0)} → ${formatBaht(next.discount || 0)}`)
  return out
}
