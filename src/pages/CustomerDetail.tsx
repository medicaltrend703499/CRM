import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { StageBadge } from '../components/Badges'
import { CustomerForm } from '../components/CustomerForm'
import { Modal } from '../components/Modal'
import { btn, btn2, card, h1, link, td, th } from '../components/ui'
import { useDb, useSession, useStore, useToday } from '../data/StoreProvider'
import { customerTotals } from '../domain/dashboard'
import { buildDraftDeal } from '../domain/deals'
import { formatBaht, formatPct, formatThaiDate } from '../domain/format'
import { calcMoney } from '../domain/money'
import { nextCheckupFor } from '../domain/reminders'

export default function CustomerDetail() {
  const { id } = useParams()
  const db = useDb()
  const me = useSession()
  const store = useStore()
  const today = useToday()
  const navigate = useNavigate()
  const [editing, setEditing] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const isExec = me?.role === 'exec'
  const c = db.customers.find((x) => x.id === id)

  if (!c) {
    return (
      <p>
        ไม่พบลูกค้า{' '}
        <Link className={link} to="/customers">
          กลับไปหน้าลูกค้า
        </Link>
      </p>
    )
  }
  const t = customerTotals(db, c.id)
  const next = nextCheckupFor(c.id, db.deals)
  const deals = db.deals.filter((d) => d.customerId === c.id)

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link className={`${link} inline-flex min-h-11 items-center text-sm sm:min-h-0`} to="/customers">
            ← ลูกค้า
          </Link>
          <h1 className={h1}>{c.name}</h1>
        </div>
        <div className="flex gap-2">
          <button type="button" className={btn2} onClick={() => setEditing(true)}>
            แก้ไขข้อมูล
          </button>
          {isExec && deals.length === 0 && (
            <button type="button" className={btn2} onClick={() => setDeleting(true)}>
              ลบลูกค้า
            </button>
          )}
          <button
            type="button"
            className={btn}
            onClick={() => {
              const dealId = store.newId('d')
              store.saveDeal(buildDraftDeal(c.id, dealId, today, me?.repName ?? db.settings.salesReps[0] ?? ''))
              navigate(`/deals/${dealId}`)
            }}
          >
            สร้างดีลใหม่
          </button>
        </div>
      </div>
      {deleting && (
        <Modal title="ลบลูกค้า" onClose={() => setDeleting(false)}>
          <div className="space-y-3 p-4">
            <p className="text-sm">
              ลบ "{c.name}" ออกจากระบบ? ลูกค้ารายนี้ยังไม่มีดีล แต่การลบกู้คืนไม่ได้
            </p>
            <div className="flex justify-end gap-2">
              <button type="button" className={btn2} onClick={() => setDeleting(false)}>
                ยกเลิก
              </button>
              <button
                type="button"
                className={btn}
                onClick={() => {
                  if (store.deleteCustomer(c.id).ok) navigate('/customers', { replace: true })
                  else setDeleting(false)
                }}
              >
                ลบลูกค้า
              </button>
            </div>
          </div>
        </Modal>
      )}
      {editing && (
        <Modal title="แก้ไขข้อมูลลูกค้า" onClose={() => setEditing(false)}>
          <CustomerForm
            bare
            initial={c}
            onCancel={() => setEditing(false)}
            onSave={(x) => {
              store.saveCustomer(x)
              setEditing(false)
            }}
          />
        </Modal>
      )}
        <dl className={`${card} grid gap-4 p-4 text-sm sm:grid-cols-2 lg:grid-cols-3`}>
          {[
            ['จังหวัด', c.province],
            ['ที่อยู่', c.address],
            ['ผู้ติดต่อ', c.contactName],
            ['เบอร์โทร', c.phone],
            ['อีเมล', c.email || '-'],
            ['ครบรอบตรวจถัดไป', next ? formatThaiDate(next) : '-'],
            ['จำนวนดีล', String(t.dealCount)],
            ['มูลค่ารวม', formatBaht(t.totalValue)],
          ].map(([k, v]) => (
            <div key={k}>
              <dt className="text-xs text-slate-500">{k}</dt>
              <dd className="font-medium text-slate-900">{v}</dd>
            </div>
          ))}
        </dl>
      <div className={`${card} overflow-x-auto`}>
        <table className="w-full">
          <thead className="border-b border-slate-200 bg-slate-50">
            <tr>
              <th className={th}>ดีล</th>
              <th className={th}>ขั้นตอน</th>
              <th className={th}>วันที่ตรวจ</th>
              <th className={`${th} text-right`}>มูลค่า</th>
              <th className={`${th} text-right`}>%กำไร</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {deals.map((d) => {
              const m = calcMoney(d)
              return (
                <tr key={d.id} className="hover:bg-slate-50">
                  <td className={td}>
                    <Link className={`${link} font-medium`} to={`/deals/${d.id}`}>
                      {d.title}
                    </Link>
                  </td>
                  <td className={td}>
                    <StageBadge stage={d.stage} />
                  </td>
                  <td className={td}>{formatThaiDate(d.checkupDate)}</td>
                  <td className={`${td} text-right`}>{formatBaht(m.value)}</td>
                  <td className={`${td} text-right`}>{formatPct(m.profitPct)}</td>
                </tr>
              )
            })}
            {deals.length === 0 && (
              <tr>
                <td className={`${td} text-slate-500`} colSpan={5}>
                  ลูกค้ารายนี้ยังไม่มีดีล
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
