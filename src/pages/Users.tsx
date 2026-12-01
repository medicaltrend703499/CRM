import { useState } from 'react'
import { Field } from '../components/Field'
import { Modal } from '../components/Modal'
import { btn, btn2, card, h1, input, td, th } from '../components/ui'
import { useDb, useSession, useStore } from '../data/StoreProvider'
import type { Result } from '../data/store'
import type { Role, User } from '../domain/types'

function PasswordReset({ user, onDone }: { user: User; onDone: (r: Result) => void }) {
  const store = useStore()
  const [open, setOpen] = useState(false)
  const [pw, setPw] = useState('')
  return (
    <>
      <button type="button" className={btn2} onClick={() => setOpen(true)} aria-label={`ตั้งรหัสผ่านใหม่ให้ ${user.username}`}>
        ตั้งรหัสผ่านใหม่
      </button>
      {open && (
        <Modal title={`ตั้งรหัสผ่านใหม่ให้ ${user.username}`} onClose={() => setOpen(false)}>
    <form
      className="space-y-3 p-4"
      onSubmit={(e) => {
        e.preventDefault()
        const r = store.setPassword(user.id, pw)
        onDone(r)
        if (r.ok) {
          setPw('')
          setOpen(false)
        }
      }}
    >
      <Field label="รหัสผ่านใหม่ (อย่างน้อย 6 ตัวอักษร)">
        <input className={input} type="password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} required />
      </Field>
      <div className="flex gap-2">
        <button type="submit" className={btn}>
          บันทึก
        </button>
        <button type="button" className={btn2} onClick={() => setOpen(false)}>
          ยกเลิก
        </button>
      </div>
    </form>
        </Modal>
      )}
    </>
  )
}

export default function Users() {
  const db = useDb()
  const me = useSession()
  const store = useStore()
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [username, setUsername] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [role, setRole] = useState<Role>('sales')
  const [repName, setRepName] = useState('')
  const [password, setPassword] = useState('')
  const [adding, setAdding] = useState(false)

  const report = (r: Result, okText: string) => setMsg(r.ok ? { ok: true, text: okText } : { ok: false, text: r.reason })

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className={h1}>ผู้ใช้</h1>
        <button type="button" className={btn} onClick={() => setAdding(true)}>
          เพิ่มบัญชีผู้ใช้
        </button>
      </div>
      {msg && (
        <p role="status" className={`rounded-lg p-3 text-sm ${msg.ok ? 'bg-emerald-50 text-emerald-900' : 'bg-amber-50 text-amber-900'}`}>
          {msg.text}
        </p>
      )}

      {adding && (
      <Modal title="เพิ่มบัญชีผู้ใช้" onClose={() => setAdding(false)}>
      <form
        className="grid gap-3 p-4 sm:grid-cols-2"
        onSubmit={(e) => {
          e.preventDefault()
          const r = store.createUser({ username, displayName, role, repName: repName || undefined, password })
          report(r, `สร้างบัญชี ${username.trim()} แล้ว`)
          if (r.ok) {
            setUsername('')
            setDisplayName('')
            setPassword('')
            setRepName('')
            setAdding(false)
          }
        }}
      >
        <Field label="ชื่อผู้ใช้ (สำหรับล็อกอิน)">
          <input className={input} value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="off" required />
        </Field>
        <Field label="ชื่อที่แสดง">
          <input className={input} value={displayName} onChange={(e) => setDisplayName(e.target.value)} required />
        </Field>
        <Field label="บทบาท">
          <select className={input} value={role} onChange={(e) => setRole(e.target.value as Role)}>
            <option value="sales">เซลล์</option>
            <option value="exec">ผู้บริหาร</option>
          </select>
        </Field>
        {role === 'sales' && (
          <Field label="เซลล์ผู้ดูแล (เห็นเฉพาะดีลของชื่อนี้)">
            <select className={input} value={repName} onChange={(e) => setRepName(e.target.value)} required>
              <option value="">เลือกชื่อเซลล์</option>
              {db.settings.salesReps.map((r) => (
                <option key={r}>{r}</option>
              ))}
            </select>
          </Field>
        )}
        <Field label="รหัสผ่าน (อย่างน้อย 6 ตัวอักษร)">
          <input className={input} type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </Field>
        <div className="flex gap-2 sm:col-span-2">
          <button type="submit" className={btn}>
            สร้างบัญชี
          </button>
          <button type="button" className={btn2} onClick={() => setAdding(false)}>
            ยกเลิก
          </button>
        </div>
      </form>
      </Modal>
      )}

      <div className={`${card} overflow-x-auto`}>
        <table className="w-full">
          <thead className="border-b border-slate-200 bg-slate-50">
            <tr>
              <th className={th}>ชื่อที่แสดง</th>
              <th className={th}>ชื่อผู้ใช้</th>
              <th className={th}>บทบาท</th>
              <th className={th}>เซลล์ผู้ดูแล</th>
              <th className={th}>สถานะ</th>
              <th className={th}></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {db.users.map((u) => (
              <tr key={u.id} className={u.active ? '' : 'bg-slate-50 text-slate-400'}>
                <td className={`${td} font-medium`}>
                  {u.displayName}
                  {u.id === me?.id && <span className="ml-2 text-xs text-teal-700">(คุณ)</span>}
                </td>
                <td className={td}>{u.username}</td>
                <td className={td}>{u.role === 'exec' ? 'ผู้บริหาร' : 'เซลล์'}</td>
                <td className={td}>{u.repName ?? '-'}</td>
                <td className={td}>{u.active ? 'ใช้งาน' : 'ปิดใช้งาน'}</td>
                <td className={`${td} space-x-2`}>
                  <PasswordReset user={u} onDone={(r) => report(r, `ตั้งรหัสผ่านใหม่ให้ ${u.username} แล้ว`)} />
                  <button
                    type="button"
                    className={btn2}
                    onClick={() => report(store.setUserActive(u.id, !u.active), u.active ? `ปิดใช้งาน ${u.username} แล้ว` : `เปิดใช้งาน ${u.username} แล้ว`)}
                  >
                    {u.active ? 'ปิดใช้งาน' : 'เปิดใช้งาน'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
