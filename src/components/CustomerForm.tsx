import { useState } from 'react'
import type { Customer } from '../domain/types'
import { Field } from './Field'
import { btn, btn2, card, input } from './ui'

export function CustomerForm({
  initial,
  onSave,
  onCancel,
  bare,
}: {
  /** bare: no card border/shadow, for use inside a modal that already provides one */
  bare?: boolean
  initial: Customer
  onSave: (c: Customer) => void
  onCancel: () => void
}) {
  const [c, setC] = useState(initial)
  const set = (k: keyof Customer) => (e: React.ChangeEvent<HTMLInputElement>) => setC({ ...c, [k]: e.target.value })
  const valid = c.name.trim() !== ''
  return (
    <form
      className={`${bare ? '' : card} grid gap-3 p-4 sm:grid-cols-2`}
      onSubmit={(e) => {
        e.preventDefault()
        if (valid) onSave({ ...c, name: c.name.trim() })
      }}
    >
      <Field label="ชื่อองค์กร">
        <input className={input} value={c.name} onChange={set('name')} required />
      </Field>
      <Field label="จังหวัด">
        <input className={input} value={c.province} onChange={set('province')} />
      </Field>
      <Field label="ที่อยู่">
        <input className={input} value={c.address} onChange={set('address')} />
      </Field>
      <Field label="ผู้ติดต่อ">
        <input className={input} value={c.contactName} onChange={set('contactName')} />
      </Field>
      <Field label="เบอร์โทร">
        <input className={input} value={c.phone} onChange={set('phone')} />
      </Field>
      <Field label="อีเมล">
        <input className={input} type="email" value={c.email ?? ''} onChange={set('email')} />
      </Field>
      <div className="flex gap-2 sm:col-span-2">
        <button type="submit" className={btn} disabled={!valid}>
          บันทึก
        </button>
        <button type="button" className={btn2} onClick={onCancel}>
          ยกเลิก
        </button>
      </div>
    </form>
  )
}
