const MONTHS = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.']

export function formatBaht(n: number): string {
  return `฿${Math.round(n).toLocaleString('en-US')}`
}

export function formatThaiDate(iso: string): string {
  if (!iso) return '-'
  const [y, m, d] = iso.split('-').map(Number)
  return `${d} ${MONTHS[m - 1]} ${y + 543}`
}

export function formatPct(n: number): string {
  return `${n.toFixed(1)}%`
}
