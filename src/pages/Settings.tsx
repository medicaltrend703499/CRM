import { useState } from 'react'
import { Field } from '../components/Field'
import { Modal } from '../components/Modal'
import { btn, btn2, card, h1, input } from '../components/ui'
import { useDb, useSession, useStore } from '../data/StoreProvider'
import { computeApproval } from '../domain/approval'

export default function Settings() {
  const db = useDb()
  const store = useStore()
  const isExec = useSession()?.role === 'exec'
  const [threshold, setThreshold] = useState(String(db.settings.approvalThresholdPct))
  const [competitor, setCompetitor] = useState('')
  const [reason, setReason] = useState('')
  const [rep, setRep] = useState('')
  const [confirmAll, setConfirmAll] = useState(false)
  const pct = Number(threshold)
  const requireAll = !!db.settings.requireAllApproval
  // quotes that would newly wait for approval if the switch is turned on
  const newlyPending = db.deals.filter(
    (d) => d.stage === 'quote' && d.approval.status !== 'pending' && computeApproval(d, db.settings.approvalThresholdPct, true).status === 'pending',
  ).length
  const pendingNow = db.deals.filter((d) => d.stage === 'quote' && d.approval.status === 'pending').length
  const pctValid = threshold !== '' && Number.isFinite(pct) && pct >= 0 && pct <= 100

  return (
    <div className="space-y-6">
      <h1 className={h1}>ตั้งค่า</h1>
      {!isExec && <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">ตั้งค่าแก้ได้เฉพาะผู้บริหาร — ออกจากระบบแล้วเข้าด้วยบัญชีผู้บริหาร</p>}

      <section className={`${card} space-y-3 p-4`}>
        <h2 className="font-medium">การอนุมัติราคา</h2>
        <label className="flex min-h-11 items-start gap-2 text-sm sm:min-h-0">
          <input
            type="checkbox"
            className="mt-1 size-4 accent-teal-700"
            disabled={!isExec}
            checked={requireAll}
            onChange={(e) => (e.target.checked ? setConfirmAll(true) : store.saveSettings({ ...db.settings, requireAllApproval: false }))}
          />
          <span>
            ต้องอนุมัติทุกดีล
            <span className="block text-slate-500">เปิดแล้วทุกใบเสนอราคารอผู้บริหารตัดสินใจก่อน ไม่ว่ากำไรเท่าไร (เกณฑ์ด้านล่างจะไม่ถูกใช้)</span>
            {requireAll && <span className="block font-medium text-teal-800">ตอนนี้มี {pendingNow} ดีลรออนุมัติ</span>}
          </span>
        </label>
        <form
          className="flex flex-wrap items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            if (pctValid) store.saveSettings({ ...db.settings, approvalThresholdPct: pct })
          }}
        >
          <Field label="ดีลที่กำไรต่ำกว่า (%)" hint={requireAll ? 'ไม่ถูกใช้ขณะเปิด "ต้องอนุมัติทุกดีล"' : 'ดีลในขั้นเสนอราคาจะถูกคำนวณสถานะอนุมัติใหม่'}>
            <input className={`${input} w-32`} type="number" min={0} max={100} disabled={!isExec || requireAll} value={threshold} onChange={(e) => setThreshold(e.target.value)} />
          </Field>
          <button type="submit" className={btn} disabled={!isExec || !pctValid || requireAll}>
            บันทึก
          </button>
        </form>
      </section>

      <section className={`${card} space-y-3 p-4`}>
        <h2 className="font-medium">เซลล์</h2>
        <p className="text-sm text-slate-500">รายชื่อที่เลือกเป็น "เซลล์ผู้ดูแล" ในแต่ละดีล การลบชื่อไม่กระทบดีลที่ใช้ชื่อนั้นอยู่</p>
        <ul className="flex flex-wrap gap-2">
          {db.settings.salesReps.map((r) => (
            <li key={r} className="flex items-center gap-1 rounded-full bg-slate-100 py-1 pl-3 pr-1 text-sm">
              {r}
              <button
                type="button"
                aria-label={`ลบเซลล์ ${r}`}
                disabled={!isExec || db.settings.salesReps.length <= 1}
                className="relative inline-flex size-6 items-center justify-center rounded-full text-slate-500 before:absolute before:-inset-2.5 before:content-[''] hover:bg-slate-200 disabled:opacity-40"
                onClick={() => store.saveSettings({ ...db.settings, salesReps: db.settings.salesReps.filter((x) => x !== r) })}
              >
                ×
              </button>
            </li>
          ))}
        </ul>
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            const r = rep.trim()
            if (r && !db.settings.salesReps.includes(r)) {
              store.saveSettings({ ...db.settings, salesReps: [...db.settings.salesReps, r] })
              setRep('')
            }
          }}
        >
          <input className={`${input} max-w-xs`} aria-label="ชื่อเซลล์ใหม่" placeholder="ชื่อเซลล์ใหม่" disabled={!isExec} value={rep} onChange={(e) => setRep(e.target.value)} />
          <button type="submit" className={btn2} disabled={!isExec}>
            เพิ่ม
          </button>
        </form>
      </section>

      <section className={`${card} space-y-3 p-4`}>
        <h2 className="font-medium">คู่แข่ง</h2>
        <ul className="flex flex-wrap gap-2">
          {db.competitors.map((c) => (
            <li key={c.id} className="rounded-full bg-slate-100 px-3 py-1 text-sm">
              {c.name}
            </li>
          ))}
        </ul>
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            if (competitor.trim()) {
              store.saveCompetitor({ id: store.newId('x'), name: competitor.trim() })
              setCompetitor('')
            }
          }}
        >
          <input className={`${input} max-w-xs`} aria-label="ชื่อคู่แข่งใหม่" placeholder="ชื่อคู่แข่งใหม่" disabled={!isExec} value={competitor} onChange={(e) => setCompetitor(e.target.value)} />
          <button type="submit" className={btn2} disabled={!isExec}>
            เพิ่ม
          </button>
        </form>
      </section>

      <section className={`${card} space-y-3 p-4`}>
        <h2 className="font-medium">เหตุผลที่แพ้</h2>
        <ul className="flex flex-wrap gap-2">
          {db.settings.lostReasons.map((r) => (
            <li key={r} className="flex items-center gap-1 rounded-full bg-slate-100 py-1 pl-3 pr-1 text-sm">
              {r}
              <button
                type="button"
                aria-label={`ลบเหตุผล ${r}`}
                disabled={!isExec || db.settings.lostReasons.length <= 1}
                className="relative inline-flex size-6 items-center justify-center rounded-full text-slate-500 before:absolute before:-inset-2.5 before:content-[''] hover:bg-slate-200 disabled:opacity-40"
                onClick={() => store.saveSettings({ ...db.settings, lostReasons: db.settings.lostReasons.filter((x) => x !== r) })}
              >
                ×
              </button>
            </li>
          ))}
        </ul>
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            const r = reason.trim()
            if (r && !db.settings.lostReasons.includes(r)) {
              store.saveSettings({ ...db.settings, lostReasons: [...db.settings.lostReasons, r] })
              setReason('')
            }
          }}
        >
          <input className={`${input} max-w-xs`} aria-label="เหตุผลใหม่" placeholder="เหตุผลใหม่" disabled={!isExec} value={reason} onChange={(e) => setReason(e.target.value)} />
          <button type="submit" className={btn2} disabled={!isExec}>
            เพิ่ม
          </button>
        </form>
      </section>

      <section className={`${card} space-y-2 p-4`}>
        <h2 className="font-medium">ข้อมูลเดโม</h2>
        <p className="text-sm text-slate-500">ล้างข้อมูลที่แก้ไว้ทั้งหมด แล้วสร้างข้อมูลตัวอย่างใหม่ตามวันนี้</p>
        <button
          type="button"
          className={btn2}
          disabled={!isExec}
          onClick={() => {
            if (window.confirm('รีเซ็ตข้อมูลเดโมทั้งหมด? ข้อมูลที่แก้ไว้จะหายไป')) store.resetDemo()
          }}
        >
          รีเซ็ตข้อมูลเดโม
        </button>
      </section>
      {confirmAll && (
        <Modal title="เปิด “ต้องอนุมัติทุกดีล”" onClose={() => setConfirmAll(false)}>
          <div className="space-y-3 p-4">
            <p className="text-sm">
              {newlyPending > 0
                ? `จะมี ${newlyPending} ดีลในขั้นเสนอราคาที่เปลี่ยนเป็น "รออนุมัติ" และเซลล์ย้ายดีลเหล่านั้นไม่ได้จนกว่าผู้บริหารจะตัดสินใจ`
                : 'ไม่มีดีลที่ต้องเปลี่ยนสถานะตอนนี้ แต่ใบเสนอราคาใหม่ทุกใบจะรออนุมัติ'}
            </p>
            <div className="flex justify-end gap-2">
              <button type="button" className={btn2} onClick={() => setConfirmAll(false)}>
                ยกเลิก
              </button>
              <button
                type="button"
                className={btn}
                onClick={() => {
                  store.saveSettings({ ...db.settings, requireAllApproval: true })
                  setConfirmAll(false)
                }}
              >
                เปิดใช้งาน
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}
