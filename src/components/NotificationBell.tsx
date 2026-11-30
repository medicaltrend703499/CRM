import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useDb, useStore, useToday } from '../data/StoreProvider'
import { getReminders } from '../domain/reminders'
import { formatThaiDate } from '../domain/format'
import { btn, btn2, card } from './ui'

export function NotificationBell() {
  const db = useDb()
  const store = useStore()
  const today = useToday()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const reminders = getReminders(db.deals, today)

  return (
    <div className="relative">
      <button
        type="button"
        aria-label={`แจ้งเตือนรอบตรวจ ${reminders.length} รายการ`}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="relative inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-slate-700 transition hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-teal-700 sm:min-h-9 sm:min-w-9"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0" />
        </svg>
        {reminders.length > 0 && (
          <span className="absolute -right-0.5 -top-0.5 min-w-5 rounded-full bg-rose-600 px-1 text-center text-xs font-medium text-white">
            {reminders.length}
          </span>
        )}
      </button>
      {open && (
        <div className={`${card} absolute right-0 z-30 mt-2 w-[min(22rem,calc(100vw-2rem))] p-2 shadow-lg`} role="dialog" aria-label="แจ้งเตือนรอบตรวจ">
          {reminders.length === 0 && <p className="p-3 text-sm text-slate-500">ยังไม่มีลูกค้าที่ใกล้ครบรอบตรวจ</p>}
          <ul className="max-h-[70vh] divide-y divide-slate-100 overflow-auto">
            {reminders.map((r) => {
              const customer = db.customers.find((c) => c.id === r.customerId)
              return (
                <li key={r.dealId} className="space-y-2 p-3">
                  <div className="flex items-start justify-between gap-2">
                    <Link to={`/customers/${r.customerId}`} onClick={() => setOpen(false)} className="text-sm font-medium text-slate-900 hover:underline">
                      {customer?.name}
                    </Link>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${r.overdue ? 'bg-rose-100 text-rose-800' : 'bg-amber-100 text-amber-900'}`}
                    >
                      {r.overdue ? `เลยกำหนด ${-r.daysLeft} วัน` : `อีก ${r.daysLeft} วัน`}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500">
                    ครบรอบตรวจ {formatThaiDate(r.dueDate)} · เซลล์ {db.deals.find((d) => d.id === r.dealId)?.salesRep || '-'}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      className={btn}
                      onClick={() => {
                        const id = store.createNextRound(r.dealId)
                        setOpen(false)
                        navigate(`/deals/${id}`)
                      }}
                    >
                      สร้างดีลรอบใหม่
                    </button>
                    <button type="button" className={btn2} onClick={() => store.dismissReminder(r.dealId)}>
                      ปิดแจ้งเตือน
                    </button>
                  </div>
                </li>
              )
            })}
          </ul>
        </div>
      )}
    </div>
  )
}
