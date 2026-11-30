import { useState } from 'react'
import type { LostInfo } from '../domain/stages'
import type { Competitor } from '../domain/types'
import { Field } from './Field'
import { btn, btn2, card, input } from './ui'

export function LostDialog({
  competitors,
  lostReasons,
  onConfirm,
  onCancel,
}: {
  competitors: Competitor[]
  lostReasons: string[]
  onConfirm: (info: LostInfo) => void
  onCancel: () => void
}) {
  const [reason, setReason] = useState('')
  const [note, setNote] = useState('')
  const [winner, setWinner] = useState('')

  return (
    <div
      className="fixed inset-0 z-40 flex items-end justify-center bg-slate-900/40 p-4 sm:items-center"
      onKeyDown={(e) => e.key === 'Escape' && onCancel()}
    >
      <form
        role="dialog"
        aria-modal="true"
        aria-labelledby="lost-title"
        className={`${card} w-full max-w-md space-y-3 p-5 shadow-xl`}
        onSubmit={(e) => {
          e.preventDefault()
          if (reason) onConfirm({ reason, note: note.trim() || undefined, winnerCompetitorId: winner || undefined })
        }}
      >
        <h2 id="lost-title" className="text-lg font-bold">
          บันทึกเหตุผลที่แพ้
        </h2>
        <Field label="แพ้เพราะอะไร (จำเป็น)">
          <select className={input} value={reason} onChange={(e) => setReason(e.target.value)} autoFocus required>
            <option value="">เลือกเหตุผล</option>
            {lostReasons.map((r) => (
              <option key={r}>{r}</option>
            ))}
          </select>
        </Field>
        <Field label="คู่แข่งที่ชนะ (ถ้ามี)">
          <select className={input} value={winner} onChange={(e) => setWinner(e.target.value)}>
            <option value="">ไม่ระบุ</option>
            {competitors.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="หมายเหตุ">
          <textarea className={input} rows={3} value={note} onChange={(e) => setNote(e.target.value)} />
        </Field>
        <div className="flex justify-end gap-2">
          <button type="button" className={btn2} onClick={onCancel}>
            ยกเลิก
          </button>
          <button type="submit" className={btn} disabled={!reason}>
            ยืนยัน
          </button>
        </div>
      </form>
    </div>
  )
}
