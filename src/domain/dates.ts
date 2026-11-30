// All dates are ISO 'YYYY-MM-DD' in LOCAL time; never parse with new Date(iso) (that is UTC).

function parse(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d)
}

function toIso(d: Date): string {
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${mm}-${dd}`
}

export function todayIso(d: Date = new Date()): string {
  return toIso(d)
}

export function addDays(iso: string, n: number): string {
  const d = parse(iso)
  d.setDate(d.getDate() + n)
  return toIso(d)
}

export function addMonths(iso: string, n: number): string {
  const d = parse(iso)
  const day = d.getDate()
  d.setDate(1)
  d.setMonth(d.getMonth() + n)
  const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()
  d.setDate(Math.min(day, last))
  return toIso(d)
}

export function daysBetween(fromIso: string, toIso_: string): number {
  const ms = parse(toIso_).getTime() - parse(fromIso).getTime()
  return Math.round(ms / 86_400_000)
}
