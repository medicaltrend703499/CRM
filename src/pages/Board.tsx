import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import type { DragEndEvent, DragStartEvent } from '@dnd-kit/core'
import { useEffect, useState } from 'react'
import type { KeyboardEventHandler } from 'react'
import { Link } from 'react-router-dom'
import { ApprovalBadge, StageBadge } from '../components/Badges'
import { LostDialog } from '../components/LostDialog'
import { cardLink, h1, input } from '../components/ui'
import { useDb, useSession, useStore } from '../data/StoreProvider'
import { formatBaht, formatPct, formatThaiDate } from '../domain/format'
import { calcMoney } from '../domain/money'
import { STAGES, STAGE_LABEL } from '../domain/stages'
import type { LostInfo } from '../domain/stages'
import type { Customer, Deal, Stage } from '../domain/types'

function DealCard({ deal, customer, dragging }: { deal: Deal; customer?: Customer; dragging?: boolean }) {
  const m = calcMoney(deal)
  return (
    <div className={`${cardLink} space-y-1 p-3 ${dragging ? 'rotate-0 shadow-lg' : ''}`}>
      <Link to={`/deals/${deal.id}`} className="-my-2 block py-2 text-sm font-medium text-slate-900 hover:underline">
        {customer?.name ?? '-'}
      </Link>
      <p className="text-xs text-slate-500">{deal.title}</p>
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-sm font-bold">{formatBaht(m.value)}</span>
        <span className="text-xs text-slate-600">กำไร {formatPct(m.profitPct)}</span>
      </div>
      <p className="text-xs text-slate-500">
        ตรวจ {formatThaiDate(deal.checkupDate)} · {deal.salesRep || 'ไม่มีเซลล์'}
      </p>
      <ApprovalBadge status={deal.approval.status} />
    </div>
  )
}

function DraggableCard({ deal, customer }: { deal: Deal; customer?: Customer }) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, isDragging } = useDraggable({ id: deal.id })
  // Mouse/touch drag works from anywhere on the card; keyboard drag lives on a separate handle so Enter on the link still opens the deal.
  const { onKeyDown, ...pointerListeners } = listeners ?? {}
  return (
    <div ref={setNodeRef} {...pointerListeners} className={`relative cursor-grab touch-manipulation ${isDragging ? 'opacity-40' : ''}`}>
      <DealCard deal={deal} customer={customer} />
      <button
        type="button"
        ref={setActivatorNodeRef}
        {...attributes}
        onKeyDown={onKeyDown as KeyboardEventHandler<HTMLButtonElement> | undefined}
        aria-label={`ย้ายดีล ${customer?.name ?? ''} (กด Space แล้วใช้ลูกศร)`}
        className="absolute right-2 top-2 inline-flex size-6 items-center justify-center rounded-md text-slate-400 before:absolute before:-inset-2.5 before:content-[''] hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-2 focus-visible:outline-teal-700"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <circle cx="9" cy="6" r="1.8" /><circle cx="15" cy="6" r="1.8" /><circle cx="9" cy="12" r="1.8" /><circle cx="15" cy="12" r="1.8" /><circle cx="9" cy="18" r="1.8" /><circle cx="15" cy="18" r="1.8" />
        </svg>
      </button>
    </div>
  )
}

function Column({ stage, deals, customers }: { stage: Stage; deals: Deal[]; customers: Customer[] }) {
  const { setNodeRef, isOver } = useDroppable({ id: stage })
  const total = deals.reduce((a, d) => a + calcMoney(d).value, 0)
  return (
    <section
      ref={setNodeRef}
      aria-label={STAGE_LABEL[stage]}
      className={`flex w-72 shrink-0 flex-col rounded-xl border p-2 transition ${isOver ? 'border-teal-600 bg-teal-50' : 'border-slate-200 bg-slate-100'} ${stage === 'lost' ? 'ml-4' : ''}`}
    >
      <header className="mb-2 flex items-center justify-between gap-2 px-1">
        <StageBadge stage={stage} />
        <span className="text-xs text-slate-600">
          {deals.length} ดีล · {formatBaht(total)}
        </span>
      </header>
      <div className="min-h-24 space-y-2">
        {deals.map((d) => (
          <DraggableCard key={d.id} deal={d} customer={customers.find((c) => c.id === d.customerId)} />
        ))}
      </div>
    </section>
  )
}

export default function Board() {
  const db = useDb()
  const me = useSession()
  const store = useStore()
  const [q, setQ] = useState('')
  const [reps, setReps] = useState<string[]>([])
  const [toast, setToast] = useState('')
  const [activeId, setActiveId] = useState<string | null>(null)
  const [pendingLost, setPendingLost] = useState<string | null>(null)
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 6 } }),
    useSensor(KeyboardSensor),
  )

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(''), 5000)
    return () => clearTimeout(t)
  }, [toast])

  function handleDrop(dealId: string, to: Stage) {
    const deal = db.deals.find((d) => d.id === dealId)
    if (!deal || deal.stage === to) return
    if (to === 'lost') {
      setPendingLost(dealId)
      return
    }
    const r = store.moveDeal(dealId, to)
    if (!r.ok) setToast(r.reason)
  }

  const needle = q.trim().toLowerCase()
  const repOptions = [...new Set([...db.settings.salesReps, ...db.deals.map((d) => d.salesRep).filter(Boolean)])]
  const visible = db.deals.filter((d) => {
    if (reps.length > 0 && !reps.includes(d.salesRep)) return false
    if (!needle) return true
    return (db.customers.find((c) => c.id === d.customerId)?.name ?? '').toLowerCase().includes(needle)
  })
  const active = activeId ? db.deals.find((d) => d.id === activeId) : undefined

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className={h1}>บอร์ดดีล</h1>
        <input className={`${input} w-56`} placeholder="ค้นหาชื่อลูกค้า" aria-label="ค้นหาชื่อลูกค้า" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      {me?.role === 'exec' && repOptions.length > 1 && (
        <div role="group" aria-label="กรองตามเซลล์ (เลือกได้หลายคน)" className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-slate-600">เซลล์:</span>
          {repOptions.map((r) => {
            const on = reps.includes(r)
            return (
              <button
                key={r}
                type="button"
                aria-pressed={on}
                onClick={() => setReps(on ? reps.filter((x) => x !== r) : [...reps, r])}
                className={`min-h-11 rounded-full border px-3 text-sm transition focus-visible:outline-2 focus-visible:outline-teal-700 sm:min-h-8 ${on ? 'border-teal-700 bg-teal-700 text-white' : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'}`}
              >
                {r}
              </button>
            )
          })}
          {reps.length > 0 && (
            <button type="button" onClick={() => setReps([])} className="min-h-11 px-2 text-sm text-teal-700 underline-offset-2 hover:underline sm:min-h-8">
              ล้างตัวกรอง
            </button>
          )}
        </div>
      )}
      <p className="text-sm text-slate-500">ลากการ์ดข้ามคอลัมน์เพื่อเปลี่ยนขั้นตอน (ย้อนกลับได้)</p>
      {toast && (
        <div role="status" className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
          {toast}
        </div>
      )}
      <DndContext
        sensors={sensors}
        onDragStart={(e: DragStartEvent) => setActiveId(String(e.active.id))}
        onDragCancel={() => setActiveId(null)}
        onDragEnd={(e: DragEndEvent) => {
          setActiveId(null)
          if (e.over) handleDrop(String(e.active.id), e.over.id as Stage)
        }}
      >
        <div className="-mx-4 flex gap-3 overflow-x-auto px-4 pb-4">
          {STAGES.map((s) => (
            <Column key={s} stage={s} deals={visible.filter((d) => d.stage === s)} customers={db.customers} />
          ))}
        </div>
        <DragOverlay dropAnimation={null}>
          {active && <DealCard dragging deal={active} customer={db.customers.find((c) => c.id === active.customerId)} />}
        </DragOverlay>
      </DndContext>
      {pendingLost && (
        <LostDialog
          competitors={db.competitors}
          lostReasons={db.settings.lostReasons}
          onCancel={() => setPendingLost(null)}
          onConfirm={(info: LostInfo) => {
            const r = store.moveDeal(pendingLost, 'lost', info)
            setPendingLost(null)
            if (!r.ok) setToast(r.reason)
          }}
        />
      )}
    </div>
  )
}
