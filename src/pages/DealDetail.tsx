import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ApprovalBadge, StageBadge } from '../components/Badges'
import { Field } from '../components/Field'
import { LostDialog } from '../components/LostDialog'
import { NumInput } from '../components/NumInput'
import { btn, btn2, card, h1, input, link, td, th } from '../components/ui'
import { useDb, useSession, useStore } from '../data/StoreProvider'
import { formatBaht, formatPct, formatThaiDate } from '../domain/format'
import { calcMoney, syncLineQty } from '../domain/money'
import { isPriceLocked, STAGES, STAGE_LABEL } from '../domain/stages'
import type { LostInfo } from '../domain/stages'
import type { Deal, DealLine, Stage } from '../domain/types'

export default function DealDetail() {
  const { id } = useParams()
  const db = useDb()
  const me = useSession()
  const store = useStore()
  const [error, setError] = useState('')
  const [lostOpen, setLostOpen] = useState(false)
  const [decisionNote, setDecisionNote] = useState('')
  const deal = db.deals.find((d) => d.id === id)

  if (!deal) {
    return (
      <p>
        ไม่พบดีล{' '}
        <Link className={link} to="/board">
          กลับไปบอร์ดดีล
        </Link>
      </p>
    )
  }

  const locked = isPriceLocked(deal)
  const isExec = me?.role === 'exec'
  const m = calcMoney(deal)
  const customer = db.customers.find((c) => c.id === deal.customerId)
  const update = (patch: Partial<Deal>) => store.saveDeal({ ...deal, ...patch })
  const setLine = (i: number, patch: Partial<DealLine>) =>
    update({ lines: deal.lines.map((l, idx) => (idx === i ? { ...l, ...patch } : l)) })
  const addable = db.checkItems.filter((i) => i.active && !deal.lines.some((l) => l.checkItemId === i.id))
  const allReps = db.settings.salesReps
  const reps = allReps.includes(deal.salesRep) ? allReps : [deal.salesRep, ...allReps]
  const lockHint = locked ? 'ลากกลับไปเสนอราคาก่อนจึงแก้ราคาได้' : undefined

  function changeStage(to: Stage) {
    setError('')
    if (to === 'lost') return setLostOpen(true)
    const r = store.moveDeal(deal!.id, to)
    if (!r.ok) setError(r.reason)
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <Link className={`${link} inline-flex min-h-11 items-center text-sm sm:min-h-0`} to="/board">
            ← บอร์ดดีล
          </Link>
          <h1 className={h1}>{deal.title}</h1>
          <p className="text-sm text-slate-600">
            <Link className={`${link} inline-flex min-h-11 items-center sm:min-h-0`} to={`/customers/${deal.customerId}`}>
              {customer?.name}
            </Link>
            {deal.previousDealId && (
              <>
                {' · '}
                <Link className={link} to={`/deals/${deal.previousDealId}`}>
                  ดีลรอบก่อน
                </Link>
              </>
            )}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <StageBadge stage={deal.stage} />
          <ApprovalBadge status={deal.approval.status} />
        </div>
      </div>

      {error && (
        <div role="alert" className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
          {error}
        </div>
      )}
      {locked && <p className="rounded-lg bg-slate-100 p-3 text-sm text-slate-700">ดีลนี้ออกจากขั้น "เสนอราคา" แล้ว — รายการตรวจ จำนวน ราคา และส่วนลดถูกล็อก (ลากกลับไปเสนอราคาก่อนจึงแก้ได้)</p>}

      <section className={`${card} grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-3`}>
        <Field label="ชื่อดีล">
          <input className={input} value={deal.title} onChange={(e) => update({ title: e.target.value })} />
        </Field>
        <Field label="ลูกค้า">
          <select className={input} value={deal.customerId} onChange={(e) => update({ customerId: e.target.value })}>
            {db.customers.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="ขั้นตอน">
          <select className={input} value={deal.stage} onChange={(e) => changeStage(e.target.value as Stage)}>
            {STAGES.map((s) => (
              <option key={s} value={s}>
                {STAGE_LABEL[s]}
              </option>
            ))}
          </select>
        </Field>
        <Field label="วันที่ตรวจ" hint={deal.checkupDate ? formatThaiDate(deal.checkupDate) : 'ต้องระบุก่อนย้ายไป "เก็บเงิน"'}>
          <input className={input} type="date" value={deal.checkupDate} onChange={(e) => (e.target.value || deal.stage !== 'paid') && update({ checkupDate: e.target.value })} />
        </Field>
        <Field label="จำนวนผู้เข้าตรวจ (คน)" hint={lockHint}>
          <NumInput min={0} disabled={locked} value={deal.headcount} onCommit={(n) => store.saveDeal(syncLineQty(deal, Math.floor(n)))} />
        </Field>
        <Field label="เซลล์ผู้ดูแล" hint={isExec ? undefined : 'เปลี่ยนได้เฉพาะผู้บริหาร'}>
          <select className={input} disabled={!isExec} value={deal.salesRep} onChange={(e) => update({ salesRep: e.target.value })}>
            {reps.map((r) => (
              <option key={r}>{r}</option>
            ))}
          </select>
        </Field>
        <Field label="รอบตรวจซ้ำ (เดือน)">
          <NumInput min={1} value={deal.recallMonths} onCommit={(n) => update({ recallMonths: Math.max(1, Math.floor(n)) })} />
        </Field>
      </section>

      <section className={`${card} overflow-x-auto`}>
        <table className="w-full">
          <thead className="border-b border-slate-200 bg-slate-50">
            <tr>
              <th className={th}>รายการตรวจ</th>
              <th className={`${th} text-right`}>จำนวน</th>
              <th className={`${th} text-right`}>ราคา/หัว</th>
              <th className={`${th} text-right`}>ต้นทุน/หัว</th>
              <th className={`${th} text-right`}>รวม</th>
              <th className={th}></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {deal.lines.map((l, i) => (
              <tr key={l.checkItemId}>
                <td className={td}>{l.name}</td>
                <td className={`${td} text-right`}>
                  <NumInput
                    className="w-24 text-right"
                    aria-label={`จำนวน ${l.name}`}
                    min={0}
                    disabled={locked}
                    value={l.qty}
                    onCommit={(n) => setLine(i, { qty: Math.floor(n), qtyOverridden: true })}
                  />
                </td>
                <td className={`${td} text-right`}>
                  <NumInput
                    className="w-28 text-right"
                    aria-label={`ราคาต่อหัว ${l.name}`}
                    min={0}
                    disabled={locked}
                    value={l.price}
                    onCommit={(n) => setLine(i, { price: n })}
                  />
                </td>
                <td className={`${td} text-right`}>{formatBaht(l.cost)}</td>
                <td className={`${td} text-right font-medium`}>{formatBaht(l.price * l.qty)}</td>
                <td className={td}>
                  <button type="button" className={btn2} disabled={locked} aria-label={`ลบ ${l.name}`} onClick={() => update({ lines: deal.lines.filter((_, idx) => idx !== i) })}>
                    ลบ
                  </button>
                </td>
              </tr>
            ))}
            {deal.lines.length === 0 && (
              <tr>
                <td className={`${td} text-slate-500`} colSpan={6}>
                  ยังไม่มีรายการตรวจ — เพิ่มจากรายการด้านล่าง
                </td>
              </tr>
            )}
          </tbody>
        </table>
        <div className="border-t border-slate-200 p-3">
          <AddItem
            disabled={locked}
            items={addable}
            onAdd={(itemId) => {
              const it = db.checkItems.find((x) => x.id === itemId)!
              update({
                lines: [
                  ...deal.lines,
                  { checkItemId: it.id, name: it.name, qty: deal.headcount, qtyOverridden: false, listPrice: it.price, price: it.price, cost: it.cost },
                ],
              })
            }}
          />
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className={`${card} space-y-2 p-4`}>
          <h2 className="font-medium">สรุปเงิน</h2>
          <dl className="space-y-1 text-sm">
            <Row k="ราคาตั้ง" v={formatBaht(m.listTotal)} />
            <div className="flex items-center justify-between gap-3">
              <dt className="text-slate-600">ส่วนลดท้ายบิล (บาท)</dt>
              <dd>
                <NumInput className="w-32 text-right" aria-label="ส่วนลดท้ายบิล" min={0} disabled={locked} value={deal.discount} onCommit={(n) => update({ discount: n })} />
              </dd>
            </div>
            <Row k="มูลค่าดีล" v={formatBaht(m.value)} strong />
            <Row k="ต้นทุน" v={formatBaht(m.cost)} />
            <Row k="กำไร" v={formatBaht(m.profit)} strong />
            <Row k="%กำไร" v={formatPct(m.profitPct)} />
          </dl>
        </section>

        <section className={`${card} space-y-3 p-4`}>
          <h2 className="font-medium">การอนุมัติราคา</h2>
          {deal.approval.status === 'none' && (
            <p className="text-sm text-slate-600">ไม่ต้องอนุมัติ (กำไรไม่ต่ำกว่าเกณฑ์ {db.settings.approvalThresholdPct}% หรือยังไม่มีรายการ)</p>
          )}
          {deal.approval.status !== 'none' && (
            <p className="text-sm">
              สถานะ: <ApprovalBadge status={deal.approval.status} />
              {deal.approval.by && (
                <span className="text-slate-600">
                  {' '}
                  โดย {deal.approval.by} {deal.approval.at && formatThaiDate(deal.approval.at)}
                </span>
              )}
            </p>
          )}
          {deal.approval.note && <p className="text-sm text-slate-600">หมายเหตุ: {deal.approval.note}</p>}
          {deal.approval.status === 'pending' &&
            deal.stage === 'quote' &&
            (isExec ? (
              <div className="space-y-2">
                <Field label="หมายเหตุการอนุมัติ">
                  <input className={input} value={decisionNote} onChange={(e) => setDecisionNote(e.target.value)} />
                </Field>
                <div className="flex gap-2">
                  <button
                    type="button"
                    className={btn}
                    onClick={() => {
                      store.decideApproval(deal.id, 'approved', decisionNote.trim() || undefined)
                      setDecisionNote('')
                    }}
                  >
                    อนุมัติ
                  </button>
                  <button
                    type="button"
                    className={btn2}
                    onClick={() => {
                      store.decideApproval(deal.id, 'rejected', decisionNote.trim() || undefined)
                      setDecisionNote('')
                    }}
                  >
                    ไม่อนุมัติ
                  </button>
                </div>
              </div>
            ) : (
              <p className="text-sm text-slate-500">รอผู้บริหารอนุมัติ — สลับเป็นบทบาทผู้บริหารเพื่ออนุมัติ</p>
            ))}
        </section>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className={`${card} space-y-3 p-4`}>
          <h2 className="font-medium">คู่แข่ง</h2>
          <div className="flex flex-wrap gap-x-4 gap-y-2">
            {db.competitors.map((c) => (
              <label key={c.id} className="flex min-h-11 items-center gap-2 text-sm sm:min-h-0">
                <input
                  type="checkbox"
                  className="size-4 accent-teal-700"
                  checked={deal.competitorIds.includes(c.id)}
                  onChange={(e) =>
                    update({ competitorIds: e.target.checked ? [...deal.competitorIds, c.id] : deal.competitorIds.filter((x) => x !== c.id) })
                  }
                />
                {c.name}
              </label>
            ))}
          </div>
          {deal.stage === 'lost' && (
            <div className="rounded-lg bg-rose-50 p-3 text-sm text-rose-900">
              <p className="font-medium">แพ้เพราะ: {deal.lostReason}</p>
              {deal.winnerCompetitorId && <p>คู่แข่งที่ชนะ: {db.competitors.find((c) => c.id === deal.winnerCompetitorId)?.name}</p>}
              {deal.lostNote && <p>หมายเหตุ: {deal.lostNote}</p>}
            </div>
          )}
        </section>
        <section className={`${card} space-y-3 p-4`}>
          <h2 className="font-medium">หมายเหตุ</h2>
          <textarea className={input} rows={3} aria-label="หมายเหตุดีล" value={deal.note ?? ''} onChange={(e) => update({ note: e.target.value })} />
        </section>
      </div>

      <section className={`${card} p-4`}>
        <h2 className="mb-2 font-medium">ประวัติ</h2>
        <ol className="space-y-1 text-sm">
          {[...deal.history].reverse().map((h, i) => (
            <li key={i} className="flex flex-wrap gap-x-3 text-slate-700">
              <span className="text-slate-500">{formatThaiDate(h.at)}</span>
              <span>
                {h.action}
                {h.from && h.to && ` ${STAGE_LABEL[h.from]} → ${STAGE_LABEL[h.to]}`}
              </span>
              <span className="text-slate-500">({h.role === 'exec' ? 'ผู้บริหาร' : 'เซลล์'})</span>
            </li>
          ))}
        </ol>
      </section>

      {lostOpen && (
        <LostDialog
          competitors={db.competitors}
          lostReasons={db.settings.lostReasons}
          onCancel={() => setLostOpen(false)}
          onConfirm={(info: LostInfo) => {
            setLostOpen(false)
            const r = store.moveDeal(deal.id, 'lost', info)
            if (!r.ok) setError(r.reason)
          }}
        />
      )}
    </div>
  )
}

function Row({ k, v, strong }: { k: string; v: string; strong?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className="text-slate-600">{k}</dt>
      <dd className={strong ? 'font-bold text-slate-900' : 'text-slate-900'}>{v}</dd>
    </div>
  )
}

function AddItem({ items, disabled, onAdd }: { items: { id: string; name: string }[]; disabled: boolean; onAdd: (id: string) => void }) {
  const [sel, setSel] = useState('')
  return (
    <div className="flex flex-wrap gap-2">
      <select className={`${input} max-w-xs`} aria-label="เลือกรายการตรวจที่จะเพิ่ม" disabled={disabled} value={sel} onChange={(e) => setSel(e.target.value)}>
        <option value="">เลือกรายการตรวจ</option>
        {items.map((i) => (
          <option key={i.id} value={i.id}>
            {i.name}
          </option>
        ))}
      </select>
      <button
        type="button"
        className={btn}
        disabled={disabled || !sel}
        onClick={() => {
          onAdd(sel)
          setSel('')
        }}
      >
        เพิ่มรายการ
      </button>
    </div>
  )
}
