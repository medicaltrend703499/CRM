import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Field } from '../components/Field'
import { btn, card, input } from '../components/ui'
import { useStore } from '../data/StoreProvider'
import { DEMO_EXEC, DEMO_SALES_PASSWORD } from '../domain/seed'

export default function Login() {
  const store = useStore()
  const navigate = useNavigate()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-4 px-4 py-8">
      <h1 className="text-2xl font-bold text-teal-800">Medical Trend Lab</h1>
      <form
        className={`${card} space-y-3 p-5`}
        onSubmit={(e) => {
          e.preventDefault()
          const r = store.login(username, password)
          if (r.ok) navigate('/', { replace: true })
          else setError(r.reason)
        }}
      >
        <h2 className="text-lg font-medium">เข้าสู่ระบบ</h2>
        <Field label="ชื่อผู้ใช้">
          <input className={input} value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" autoFocus required />
        </Field>
        <Field label="รหัสผ่าน">
          <input className={input} type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
        </Field>
        {error && (
          <p role="alert" className="rounded-lg bg-rose-50 p-2 text-sm text-rose-800">
            {error}
          </p>
        )}
        <button type="submit" className={`${btn} w-full`}>
          เข้าสู่ระบบ
        </button>
      </form>
      <div className="rounded-xl border border-dashed border-slate-300 p-4 text-sm text-slate-600">
        <p className="font-medium">บัญชีตัวอย่างสำหรับเดโม</p>
        <p>
          ผู้บริหาร: <code>{DEMO_EXEC.username}</code> / <code>{DEMO_EXEC.password}</code>
        </p>
        <p>
          เซลล์: <code>sales1</code> ถึง <code>sales4</code> / <code>{DEMO_SALES_PASSWORD}</code>
        </p>
        <p className="mt-2 text-xs text-slate-500">ระบบล็อกอินนี้เก็บในเบราว์เซอร์เครื่องนี้เท่านั้น ยังไม่ใช่ความปลอดภัยระดับใช้งานจริง</p>
      </div>
    </div>
  )
}
