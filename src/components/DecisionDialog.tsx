import { useState } from 'react'
import { Field } from './Field'
import { Modal } from './Modal'
import { btn, btn2, input } from './ui'

/** Approve / reject pop-up. Rejecting requires a reason so it always lands in the approval note. */
export function DecisionDialog({
  decision,
  onConfirm,
  onCancel,
}: {
  decision: 'approved' | 'rejected'
  onConfirm: (note: string | undefined) => void
  onCancel: () => void
}) {
  const [note, setNote] = useState('')
  const reject = decision === 'rejected'
  const text = note.trim()
  return (
    <Modal title={reject ? 'ไม่อนุมัติราคา' : 'อนุมัติราคา'} onClose={onCancel}>
      <form
        className="space-y-3 p-4"
        onSubmit={(e) => {
          e.preventDefault()
          if (!reject || text) onConfirm(text || undefined)
        }}
      >
        <Field label={reject ? 'เหตุผลที่ไม่อนุมัติ (จำเป็น)' : 'หมายเหตุการอนุมัติ (ไม่บังคับ)'}>
          <textarea className={input} rows={3} value={note} onChange={(e) => setNote(e.target.value)} required={reject} />
        </Field>
        <div className="flex justify-end gap-2">
          <button type="button" className={btn2} onClick={onCancel}>
            ยกเลิก
          </button>
          <button type="submit" className={btn} disabled={reject && !text}>
            {reject ? 'ไม่อนุมัติ' : 'อนุมัติ'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
