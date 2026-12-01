import { addMonths } from './dates'
import { computeApproval } from './approval'
import type { Deal, Role, Stage } from './types'

export const STAGES: Stage[] = ['quote', 'accepted', 'won', 'paid', 'lost']

export const STAGE_LABEL: Record<Stage, string> = {
  quote: 'เสนอราคา',
  accepted: 'ตอบรับ',
  won: 'ปิดดีล',
  paid: 'เก็บเงิน',
  lost: 'แพ้',
}

export interface LostInfo {
  reason: string
  note?: string
  winnerCompetitorId?: string
}

export function isPriceLocked(deal: Deal): boolean {
  return deal.stage !== 'quote'
}

export type MoveCheck = { ok: true } | { ok: false; reason: string }

export function canMove(deal: Deal, to: Stage): MoveCheck {
  if (deal.stage === to) return { ok: false, reason: 'ดีลอยู่ในขั้นตอนนี้อยู่แล้ว' }
  if (to === 'lost') return { ok: true }
  // applies in every stage (a lost deal must not be a back door); lost->quote is allowed because it re-evaluates approval
  if (to !== 'quote' && (deal.approval.status === 'pending' || deal.approval.status === 'rejected')) {
    return {
      ok: false,
      reason:
        deal.approval.status === 'pending'
          ? 'ดีลนี้รอผู้บริหารอนุมัติราคา จึงยังย้ายไปขั้นตอนนี้ไม่ได้ (ย้ายไป "แพ้" ได้เสมอ)'
          : 'ผู้บริหารไม่อนุมัติราคา ต้องปรับราคาก่อนจึงย้ายไปขั้นตอนนี้ได้ (ย้ายไป "แพ้" ได้เสมอ)',
    }
  }
  if (to === 'paid' && !deal.checkupDate) {
    return { ok: false, reason: 'ระบุวันที่ตรวจก่อนจึงย้ายไป "เก็บเงิน" ได้' }
  }
  return { ok: true }
}

export function moveDeal(
  deal: Deal,
  to: Stage,
  ctx: { nowIso: string; role: Role; thresholdPct: number; requireAll?: boolean; lost?: LostInfo },
): Deal {
  const check = canMove(deal, to)
  if (!check.ok) throw new Error(check.reason)
  if (to === 'lost' && !ctx.lost?.reason) throw new Error('ต้องระบุเหตุผลที่แพ้')

  let next: Deal = { ...deal, stage: to, updatedAt: ctx.nowIso }
  if (deal.stage === 'paid') {
    next.nextCheckupDate = undefined
    next.reminderDismissed = undefined
  }
  if (deal.stage === 'lost') {
    next.lostReason = undefined
    next.lostNote = undefined
    next.winnerCompetitorId = undefined
  }
  if (to === 'paid') next.nextCheckupDate = addMonths(deal.checkupDate, deal.recallMonths)
  if (to === 'lost' && ctx.lost) {
    next.lostReason = ctx.lost.reason
    next.lostNote = ctx.lost.note
    next.winnerCompetitorId = ctx.lost.winnerCompetitorId
  }
  if (to === 'quote') next = { ...next, approval: computeApproval(next, ctx.thresholdPct, ctx.requireAll) }
  next.history = [
    ...deal.history,
    { at: ctx.nowIso, action: 'ย้ายขั้นตอน', from: deal.stage, to, role: ctx.role },
  ]
  return next
}
