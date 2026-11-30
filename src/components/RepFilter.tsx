import { useEffect, useRef, useState } from 'react'
import { btn2, card, input } from './ui'

const MAX_CHIPS = 3

/**
 * Multi-select for sales reps that stays one line tall however many reps exist:
 * a button opens a searchable, scrollable checklist; picked names show as a few removable chips plus "+N".
 */
export function RepFilter({ options, selected, onChange }: { options: string[]; selected: string[]; onChange: (next: string[]) => void }) {
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  const box = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const needle = q.trim().toLowerCase()
  const shown = options.filter((o) => o.toLowerCase().includes(needle))
  const toggle = (r: string) => onChange(selected.includes(r) ? selected.filter((x) => x !== r) : [...selected, r])

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div ref={box} className="relative">
        <button type="button" className={btn2} aria-expanded={open} aria-haspopup="true" onClick={() => setOpen((o) => !o)}>
          {selected.length === 0 ? 'เซลล์: ทุกคน' : `เซลล์: เลือกแล้ว ${selected.length} คน`}
          <span aria-hidden="true">▾</span>
        </button>
        {open && (
          <div role="group" aria-label="เลือกเซลล์ (เลือกได้หลายคน)" className={`${card} absolute left-0 z-30 mt-2 w-72 max-w-[calc(100vw-2rem)] space-y-2 p-2 shadow-lg`}>
            <input className={input} placeholder="ค้นหาชื่อเซลล์" aria-label="ค้นหาชื่อเซลล์" value={q} onChange={(e) => setQ(e.target.value)} autoFocus />
            <ul className="max-h-64 overflow-y-auto">
              {shown.map((r) => (
                <li key={r}>
                  <label className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg px-2 text-sm hover:bg-slate-50 sm:min-h-9">
                    <input type="checkbox" className="size-4 accent-teal-700" checked={selected.includes(r)} onChange={() => toggle(r)} />
                    <span className="truncate">{r}</span>
                  </label>
                </li>
              ))}
              {shown.length === 0 && <li className="px-2 py-3 text-sm text-slate-500">ไม่พบเซลล์ที่ตรงกับคำค้น</li>}
            </ul>
            <div className="flex items-center justify-between border-t border-slate-100 pt-2 text-sm">
              <button type="button" className="min-h-11 px-2 text-teal-700 underline-offset-2 hover:underline disabled:opacity-40 sm:min-h-8" disabled={selected.length === 0} onClick={() => onChange([])}>
                ล้างทั้งหมด
              </button>
              <button type="button" className="min-h-11 px-2 text-teal-700 underline-offset-2 hover:underline sm:min-h-8" onClick={() => setOpen(false)}>
                เสร็จสิ้น
              </button>
            </div>
          </div>
        )}
      </div>
      {/* names are shown only on wider screens; on a phone the button's count keeps the row to one line */}
      <div className="hidden flex-wrap items-center gap-2 sm:flex">
        {selected.slice(0, MAX_CHIPS).map((r) => (
          <span key={r} className="inline-flex max-w-40 items-center gap-1 rounded-full bg-teal-50 py-0.5 pl-3 pr-1 text-sm text-teal-900">
            <span className="truncate">{r}</span>
            <button
              type="button"
              aria-label={`เอา ${r} ออกจากตัวกรอง`}
              onClick={() => toggle(r)}
              className="relative inline-flex size-6 items-center justify-center rounded-full hover:bg-teal-100 before:absolute before:-inset-2.5 before:content-['']"
            >
              ×
            </button>
          </span>
        ))}
        {selected.length > MAX_CHIPS && <span className="text-sm text-slate-600">+{selected.length - MAX_CHIPS} คน</span>}
      </div>
    </div>
  )
}
