import { formatBaht, formatPct, formatThaiDate } from './format'

describe('format', () => {
  it('formatThaiDate uses Buddhist year and Thai month', () => {
    expect(formatThaiDate('2025-12-15')).toBe('15 ธ.ค. 2568')
  })
  it('formatBaht groups thousands', () => {
    expect(formatBaht(1234567)).toBe('฿1,234,567')
  })
  it('formatPct has one decimal', () => {
    expect(formatPct(33.333)).toBe('33.3%')
  })
})
