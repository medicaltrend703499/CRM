import { NavLink, Outlet } from 'react-router-dom'
import { useSession, useStore } from '../data/StoreProvider'
import { btn2 } from './ui'
import { NotificationBell } from './NotificationBell'

const NAV = [
  ['/', 'แดชบอร์ด'],
  ['/board', 'บอร์ดดีล'],
  ['/customers', 'ลูกค้า'],
  ['/check-items', 'รายการตรวจ'],
] as const

// settings and user management are for executives only
const EXEC_NAV = [
  ['/settings', 'ตั้งค่า'],
  ['/users', 'ผู้ใช้'],
] as const

export function Layout() {
  const me = useSession()
  const store = useStore()
  const nav = me?.role === 'exec' ? [...NAV, ...EXEC_NAV] : NAV
  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-1 px-4 py-2">
          <span className="text-base font-bold text-teal-800">Medical Trend Lab</span>
          <nav aria-label="เมนูหลัก" className="nav-scroll order-3 -mx-1 flex w-full gap-1 overflow-x-auto md:order-none md:w-auto">
            {nav.map(([to, label]) => (
              <NavLink
                key={to}
                to={to}
                end={to === '/'}
                className={({ isActive }) =>
                  `inline-flex min-h-11 items-center whitespace-nowrap rounded-lg px-3 text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-teal-700 sm:min-h-9 ${isActive ? 'bg-teal-50 text-teal-800' : 'text-slate-600 hover:bg-slate-100'}`
                }
              >
                {label}
              </NavLink>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <NotificationBell />
            <span className="hidden text-sm text-slate-700 sm:inline">
              {me?.displayName} <span className="text-slate-500">({me?.role === 'exec' ? 'ผู้บริหาร' : 'เซลล์'})</span>
            </span>
            <button type="button" className={btn2} onClick={() => store.logout()}>
              ออกจากระบบ
            </button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-6">
        <Outlet />
      </main>
    </div>
  )
}
