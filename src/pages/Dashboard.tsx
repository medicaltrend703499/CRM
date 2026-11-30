import { Link } from 'react-router-dom'
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ApprovalBadge } from '../components/Badges'
import { card, cardLink, h1, link } from '../components/ui'
import { useDb, useToday } from '../data/StoreProvider'
import { calcDashboard } from '../domain/dashboard'
import { formatBaht, formatPct, formatThaiDate } from '../domain/format'
import { calcMoney } from '../domain/money'
import { getReminders } from '../domain/reminders'
import { STAGE_LABEL } from '../domain/stages'

const TEAL = '#0f766e'
const SLATE = '#64748b'
const AMBER = '#d97706'

function Stat({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <div className={`${card} p-4`}>
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <p className="mt-1 text-2xl font-bold text-slate-900">{value}</p>
      <p className="mt-1 text-xs text-slate-500">{note}</p>
    </div>
  )
}

export default function Dashboard() {
  const db = useDb()
  const today = useToday()
  const s = calcDashboard(db, today)
  const reminders = getReminders(db.deals, today)
  const pending = db.deals.filter((d) => d.stage === 'quote' && d.approval.status === 'pending')
  const name = (id: string) => db.customers.find((c) => c.id === id)?.name ?? '-'

  const stageData = (['quote', 'accepted', 'won', 'paid'] as const).map((k) => ({ name: STAGE_LABEL[k], value: s.valueByStage[k] }))
  const baht = (v: unknown) => formatBaht(Number(v))

  return (
    <div className="space-y-6">
      <h1 className={h1}>แดชบอร์ด</h1>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <Stat label="มูลค่าดีลที่เปิดอยู่" value={formatBaht(s.openValue)} note="เสนอราคา + ตอบรับ + ปิดดีล" />
        <Stat label="กำไรคาดการณ์" value={formatBaht(s.expectedProfit)} note="กำไรของดีลที่เปิดอยู่" />
        <Stat label="รออนุมัติ" value={`${s.pendingCount} ดีล`} note={`มูลค่ารวม ${formatBaht(s.pendingValue)}`} />
        <Stat label="ใกล้ครบรอบตรวจ" value={`${s.dueSoonCustomers} ราย`} note="ครบภายใน 30 วันหรือเลยกำหนด" />
        <Stat label="ยอดเก็บเงินแล้ว" value={formatBaht(s.collectedThisYear)} note="ดีลเก็บเงินที่วันตรวจอยู่ในปีนี้" />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <section className={`${card} p-4`}>
          <h2 className="mb-2 font-medium">มูลค่าตามขั้นตอน</h2>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stageData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" fontSize={12} />
                <YAxis fontSize={12} tickFormatter={(v) => `${Math.round(Number(v) / 1000)}k`} width={40} />
                <Tooltip formatter={baht} />
                <Bar dataKey="value" name="มูลค่า" fill={TEAL} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
        <section className={`${card} p-4`}>
          <h2 className="mb-2 font-medium">สาเหตุที่แพ้</h2>
          <div className="h-60">
            {s.lostByReason.length === 0 ? (
              <p className="text-sm text-slate-500">ยังไม่มีดีลที่แพ้</p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={s.lostByReason} layout="vertical" margin={{ left: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                  <XAxis type="number" allowDecimals={false} domain={[0, (max: number) => Math.max(max, 2)]} fontSize={12} />
                  <YAxis type="category" dataKey="reason" width={130} fontSize={12} />
                  <Tooltip />
                  <Bar dataKey="count" name="จำนวนดีล" fill={AMBER} radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </section>
        <section className={`${card} p-4`}>
          <h2 className="mb-2 font-medium">คู่แข่ง</h2>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={s.competitorStats} layout="vertical" margin={{ left: 8 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                <XAxis type="number" allowDecimals={false} domain={[0, (max: number) => Math.max(max, 2)]} fontSize={12} />
                <YAxis type="category" dataKey="name" width={120} fontSize={11} interval={0} />
                <Tooltip />
                <Legend />
                <Bar dataKey="encountered" name="เจอบ่อย" fill={SLATE} radius={[0, 4, 4, 0]} />
                <Bar dataKey="lostTo" name="แพ้ให้" fill={AMBER} radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className={`${card} p-4`}>
          <h2 className="mb-2 font-medium">ดีลรออนุมัติ</h2>
          {pending.length === 0 && <p className="text-sm text-slate-500">ไม่มีดีลรออนุมัติ</p>}
          <ul className="space-y-2">
            {pending.map((d) => (
              <li key={d.id}>
                <Link to={`/deals/${d.id}`} className={`${cardLink} flex flex-wrap items-center justify-between gap-2 p-3`}>
                  <span className="text-sm font-medium">{name(d.customerId)}</span>
                  <span className="flex items-center gap-2 text-sm">
                    {formatBaht(calcMoney(d).value)} · กำไร {formatPct(calcMoney(d).profitPct)}
                    <ApprovalBadge status={d.approval.status} />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
        <section className={`${card} p-4`}>
          <h2 className="mb-2 font-medium">รอบตรวจที่ใกล้ครบ</h2>
          {reminders.length === 0 && <p className="text-sm text-slate-500">ยังไม่มีรอบตรวจที่ใกล้ครบ</p>}
          <ul className="divide-y divide-slate-100">
            {reminders.map((r) => (
              <li key={r.dealId} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
                <Link className={`${link} font-medium`} to={`/customers/${r.customerId}`}>
                  {name(r.customerId)}
                </Link>
                <span className={r.overdue ? 'font-medium text-rose-700' : 'text-amber-800'}>
                  {formatThaiDate(r.dueDate)} · {r.overdue ? `เลยกำหนด ${-r.daysLeft} วัน` : `อีก ${r.daysLeft} วัน`} · เซลล์{' '}
                  {db.deals.find((d) => d.id === r.dealId)?.salesRep || '-'}
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  )
}
