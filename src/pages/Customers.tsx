import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { CustomerForm } from '../components/CustomerForm'
import { Modal } from '../components/Modal'
import { btn, card, h1, input, link, td, th } from '../components/ui'
import { useDb, useStore } from '../data/StoreProvider'
import { customerTotals } from '../domain/dashboard'
import { formatBaht, formatThaiDate } from '../domain/format'
import { nextCheckupFor } from '../domain/reminders'

export default function Customers() {
  const db = useDb()
  const store = useStore()
  const navigate = useNavigate()
  const [q, setQ] = useState('')
  const [adding, setAdding] = useState(false)
  const rows = db.customers.filter((c) => c.name.toLowerCase().includes(q.trim().toLowerCase()))

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className={h1}>ลูกค้า</h1>
        <div className="flex flex-wrap gap-2">
          <div className="w-full sm:w-56">
            <input className={input} placeholder="ค้นหาชื่อลูกค้า" aria-label="ค้นหาชื่อลูกค้า" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <button type="button" className={btn} onClick={() => setAdding(true)}>
            เพิ่มลูกค้า
          </button>
        </div>
      </div>
      {adding && (
        <Modal title="เพิ่มลูกค้า" onClose={() => setAdding(false)}>
          <CustomerForm
            bare
            initial={{ id: store.newId('c'), name: '', province: '', address: '', contactName: '', phone: '' }}
            onCancel={() => setAdding(false)}
            onSave={(c) => {
              store.saveCustomer(c)
              navigate(`/customers/${c.id}`)
            }}
          />
        </Modal>
      )}
      <ul className="space-y-2 sm:hidden">
        {rows.map((c) => {
          const t = customerTotals(db, c.id)
          const next = nextCheckupFor(c.id, db.deals)
          return (
            <li key={c.id} className={`${card} p-3`}>
              <Link className={`${link} text-sm font-medium`} to={`/customers/${c.id}`}>
                {c.name}
              </Link>
              <p className="text-xs text-slate-600">
                {c.province} · {c.contactName}
              </p>
              <div className="mt-1 flex flex-wrap justify-between gap-x-3 text-sm">
                <span>
                  {t.dealCount} ดีล · {formatBaht(t.totalValue)}
                </span>
                <span className="text-slate-600">ตรวจถัดไป {next ? formatThaiDate(next) : '-'}</span>
              </div>
            </li>
          )
        })}
        {rows.length === 0 && <li className="text-sm text-slate-500">ไม่พบลูกค้าที่ตรงกับคำค้น</li>}
      </ul>
      <div className={`${card} hidden overflow-x-auto sm:block`}>
        <table className="w-full">
          <thead className="border-b border-slate-200 bg-slate-50">
            <tr>
              <th className={th}>ชื่อ</th>
              <th className={th}>จังหวัด</th>
              <th className={th}>ผู้ติดต่อ</th>
              <th className={`${th} text-right`}>จำนวนดีล</th>
              <th className={`${th} text-right`}>มูลค่ารวม</th>
              <th className={th}>ครบรอบตรวจถัดไป</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((c) => {
              const t = customerTotals(db, c.id)
              const next = nextCheckupFor(c.id, db.deals)
              return (
                <tr key={c.id} className="hover:bg-slate-50">
                  <td className={td}>
                    <Link className={`${link} font-medium`} to={`/customers/${c.id}`}>
                      {c.name}
                    </Link>
                  </td>
                  <td className={td}>{c.province}</td>
                  <td className={td}>{c.contactName}</td>
                  <td className={`${td} text-right`}>{t.dealCount}</td>
                  <td className={`${td} text-right`}>{formatBaht(t.totalValue)}</td>
                  <td className={td}>{next ? formatThaiDate(next) : '-'}</td>
                </tr>
              )
            })}
            {rows.length === 0 && (
              <tr>
                <td className={`${td} text-slate-500`} colSpan={6}>
                  ไม่พบลูกค้าที่ตรงกับคำค้น
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
