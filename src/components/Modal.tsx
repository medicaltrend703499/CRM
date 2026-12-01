import { useEffect, useRef } from 'react'
import type { ReactNode } from 'react'

/** Pop-up dialog: closes on Esc or a click on the dim backdrop, focuses the first field when it opens. */
export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    box.current?.querySelector<HTMLElement>('input, select, textarea')?.focus()
  }, [])

  return (
    <div
      className="fixed inset-0 z-40 flex items-end justify-center overflow-y-auto bg-slate-900/40 p-4 sm:items-center"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
      onKeyDown={(e) => e.key === 'Escape' && onClose()}
    >
      <div ref={box} role="dialog" aria-modal="true" aria-labelledby="modal-title" className="w-full max-w-2xl rounded-xl bg-white shadow-xl">
        <h2 id="modal-title" className="px-4 pt-4 text-lg font-bold">
          {title}
        </h2>
        {children}
      </div>
    </div>
  )
}
