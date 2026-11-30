import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { CustomerForm } from '../components/CustomerForm'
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
          <input className={`${input} w-56`} placeholder="ค้นหาชื่อลูกค้า" aria-label="ค้นหาชื่อลูกค้า" value={q} onChange={(e) => setQ(e.target.value)} />
          <button type="button" className={btn} onClick={() => setAdding(true)}>
            เพิ่มลูกค้า
          </button>
        </div>
      </div>
      {adding && (
        <CustomerForm
          initial={{ id: store.newId('c'), name: '', province: '', address: '', contactName: '', phone: '' }}
          onCancel={() => setAdding(false)}
          onSave={(c) => {
            store.saveCustomer(c)
            navigate(`/customers/${c.id}`)
          }}
        />
      )}
      <div className={`${card} overflow-x-auto`}>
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
