import { STAGE_LABEL } from '../domain/stages'
import type { ApprovalStatus, Stage } from '../domain/types'

const pill = 'inline-block whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium'

const STAGE_STYLE: Record<Stage, string> = {
  quote: 'bg-sky-100 text-sky-800',
  accepted: 'bg-teal-100 text-teal-800',
  won: 'bg-emerald-100 text-emerald-800',
  paid: 'bg-slate-200 text-slate-800',
  lost: 'bg-rose-100 text-rose-800',
}

export function StageBadge({ stage }: { stage: Stage }) {
  return <span className={`${pill} ${STAGE_STYLE[stage]}`}>{STAGE_LABEL[stage]}</span>
}

const APPROVAL: Record<Exclude<ApprovalStatus, 'none'>, [string, string]> = {
  pending: ['รออนุมัติ', 'bg-amber-100 text-amber-900'],
  approved: ['อนุมัติแล้ว', 'bg-emerald-100 text-emerald-800'],
  rejected: ['ไม่อนุมัติ', 'bg-rose-100 text-rose-800'],
}

export function ApprovalBadge({ status }: { status: ApprovalStatus }) {
  if (status === 'none') return null
  const [text, cls] = APPROVAL[status]
  return <span className={`${pill} ${cls}`}>{text}</span>
}
