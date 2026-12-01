import { useState } from 'react'
import { Field } from '../components/Field'
import { Modal } from '../components/Modal'
import { btn, btn2, card, h1, input, td, th } from '../components/ui'
import { useDb, useSession, useStore } from '../data/StoreProvider'
import { formatBaht, formatPct } from '../domain/format'
import type { CheckItem } from '../domain/types'

function ItemForm({ initial, onSave, onCancel }: { initial: CheckItem; onSave: (i: CheckItem) => void; onCancel: () => void }) {
  const [i, setI] = useState(initial)
  const valid = i.name.trim() !== '' && i.price >= 0 && i.cost >= 0 && Number.isFinite(i.price) && Number.isFinite(i.cost)
  return (
    <form
      className="grid gap-3 p-4 sm:grid-cols-2"
      onSubmit={(e) => {
        e.preventDefault()
        if (valid) onSave({ ...i, name: i.name.trim() })
      }}
    >
      <Field label="ชื่อรายการ">
        <input className={input} value={i.name} onChange={(e) => setI({ ...i, name: e.target.value })} required />
      </Field>
      <Field label="หมวด">
        <input className={input} value={i.category} onChange={(e) => setI({ ...i, category: e.target.value })} />
      </Field>
      <Field label="ราคาขาย/หัว (บาท)">
        <input className={input} type="number" min={0} value={i.price} onChange={(e) => setI({ ...i, price: Number(e.target.value) })} />
      </Field>
      <Field label="ต้นทุน/หัว (บาท)">
        <input className={input} type="number" min={0} value={i.cost} onChange={(e) => setI({ ...i, cost: Number(e.target.value) })} />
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

export default function CheckItems() {
  const db = useDb()
  const store = useStore()
  const isExec = useSession()?.role === 'exec' // the catalogue is read-only for sales
  const [editing, setEditing] = useState<CheckItem | null>(null)

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className={h1}>รายการตรวจ</h1>
        {isExec && (
          <button
            type="button"
            className={btn}
            onClick={() => setEditing({ id: store.newId('k'), name: '', category: '', price: 0, cost: 0, active: true })}
          >
            เพิ่มรายการ
          </button>
        )}
      </div>
      {isExec && editing && (
        <Modal title={db.checkItems.some((x) => x.id === editing.id) ? 'แก้ไขรายการตรวจ' : 'เพิ่มรายการตรวจ'} onClose={() => setEditing(null)}>
          <ItemForm
            key={editing.id}
            initial={editing}
            onCancel={() => setEditing(null)}
            onSave={(i) => {
              store.saveCheckItem(i)
              setEditing(null)
            }}
          />
        </Modal>
      )}
      <p className="text-sm text-slate-500">
        {isExec ? 'แก้ราคาที่นี่ไม่กระทบดีลเก่า (ดีลเก็บราคาไว้ตอนเพิ่มรายการ)' : 'ดูได้อย่างเดียว — เพิ่ม แก้ไข หรือปิดใช้งานรายการตรวจได้เฉพาะผู้บริหาร'}
      </p>
      <ul className="space-y-2 sm:hidden">
        {db.checkItems.map((i) => (
          <li key={i.id} className={`${card} space-y-1 p-3 ${i.active ? '' : 'bg-slate-50 text-slate-500'}`}>
            <div className="flex items-start justify-between gap-2">
              <span className="text-sm font-medium">{i.name}</span>
              <span className="shrink-0 text-xs">{i.active ? 'ใช้งาน' : 'ปิดใช้งาน'}</span>
            </div>
            <p className="text-xs text-slate-600">{i.category}</p>
            <p className="text-sm">
              ขาย {formatBaht(i.price)} · ทุน {formatBaht(i.cost)} · กำไร {formatPct(i.price === 0 ? 0 : ((i.price - i.cost) / i.price) * 100)}
            </p>
            {isExec && (
              <div className="flex gap-2 pt-1">
                <button type="button" className={btn2} onClick={() => setEditing(i)}>
                  แก้ไข
                </button>
                <button type="button" className={btn2} onClick={() => store.saveCheckItem({ ...i, active: !i.active })}>
                  {i.active ? 'ปิดใช้งาน' : 'เปิดใช้งาน'}
                </button>
              </div>
            )}
          </li>
        ))}
      </ul>
      <div className={`${card} hidden overflow-x-auto sm:block`}>
        <table className="w-full">
          <thead className="border-b border-slate-200 bg-slate-50">
            <tr>
              <th className={th}>ชื่อรายการ</th>
              <th className={th}>หมวด</th>
              <th className={`${th} text-right`}>ราคาขาย/หัว</th>
              <th className={`${th} text-right`}>ต้นทุน/หัว</th>
              <th className={`${th} text-right`}>%กำไร</th>
              <th className={th}>สถานะ</th>
              <th className={th}></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {db.checkItems.map((i) => (
              <tr key={i.id} className={i.active ? 'hover:bg-slate-50' : 'bg-slate-50 text-slate-400'}>
                <td className={`${td} font-medium`}>{i.name}</td>
                <td className={td}>{i.category}</td>
                <td className={`${td} text-right`}>{formatBaht(i.price)}</td>
                <td className={`${td} text-right`}>{formatBaht(i.cost)}</td>
                <td className={`${td} text-right`}>{formatPct(i.price === 0 ? 0 : ((i.price - i.cost) / i.price) * 100)}</td>
                <td className={td}>{i.active ? 'ใช้งาน' : 'ปิดใช้งาน'}</td>
                <td className={`${td} space-x-2`}>
                  {isExec && (
                    <>
                      <button type="button" className={btn2} onClick={() => setEditing(i)}>
                        แก้ไข
                      </button>
                      <button type="button" className={btn2} onClick={() => store.saveCheckItem({ ...i, active: !i.active })}>
                        {i.active ? 'ปิดใช้งาน' : 'เปิดใช้งาน'}
                      </button>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
