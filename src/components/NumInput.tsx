import { useEffect, useState } from 'react'
import type { InputHTMLAttributes } from 'react'
import { input } from './ui'

type Rest = Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'type' | 'onBlur' | 'onKeyDown'>

/** Number field that commits on blur/Enter, so half-typed values (empty, 0) never reach the deal or its approval. */
export function NumInput({ value, onCommit, className = '', ...rest }: Rest & { value: number; onCommit: (n: number) => void }) {
  const [text, setText] = useState(String(value))
  useEffect(() => setText(String(value)), [value])

  function commit() {
    const n = Number(text)
    if (text.trim() === '' || !Number.isFinite(n) || n < 0) return setText(String(value))
    if (n !== value) onCommit(n)
  }

  return (
    <input
      {...rest}
      type="number"
      className={`${input} ${className}`}
      value={text}
      onChange={(e) => setText(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
    />
  )
}
