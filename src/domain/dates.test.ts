import { addDays, addMonths, daysBetween } from './dates'

describe('dates', () => {
  it('addMonths clamps 31 Jan to end of Feb (non-leap)', () => {
    expect(addMonths('2025-01-31', 1)).toBe('2025-02-28')
  })
  it('addMonths clamps 31 Jan to 29 Feb in a leap year', () => {
    expect(addMonths('2024-01-31', 1)).toBe('2024-02-29')
  })
  it('addMonths adds 12 months across the year', () => {
    expect(addMonths('2025-12-15', 12)).toBe('2026-12-15')
  })
  it('daysBetween counts to - from', () => {
    expect(daysBetween('2026-11-30', '2026-12-15')).toBe(15)
    expect(daysBetween('2026-12-15', '2026-11-30')).toBe(-15)
  })
  it('addDays crosses the year boundary', () => {
    expect(addDays('2026-12-25', 10)).toBe('2027-01-04')
  })
})
