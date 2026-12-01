import { describePriceChanges } from './changes'
import { line, makeDeal } from './testUtils'

const base = () => makeDeal({ lines: [line({ checkItemId: 'k1', name: 'ตรวจเลือด', qty: 10, price: 200 })], discount: 0, headcount: 10 })

describe('describePriceChanges', () => {
  it('is empty when nothing price-related changed', () => {
    expect(describePriceChanges(base(), { ...base(), title: 'ชื่อใหม่' })).toEqual([])
  })
  it('reports a price change with before and after', () => {
    const next = base()
    next.lines = [{ ...next.lines[0], price: 180 }]
    expect(describePriceChanges(base(), next)).toEqual([expect.stringContaining('ราคา ตรวจเลือด')])
  })
  it('reports discount, quantity, added and removed lines', () => {
    const next = base()
    next.discount = 500
    next.lines = [{ ...next.lines[0], qty: 8, qtyOverridden: true }, line({ checkItemId: 'k2', name: 'เอกซเรย์' })]
    const out = describePriceChanges(base(), next).join('|')
    expect(out).toContain('ส่วนลด')
    expect(out).toContain('จำนวน ตรวจเลือด 10 → 8')
    expect(out).toContain('เพิ่มรายการ เอกซเรย์')
    const removed = describePriceChanges(next, base()).join('|')
    expect(removed).toContain('ลบรายการ เอกซเรย์')
  })
  it('headcount change is one entry, not one per synced line', () => {
    const next = base()
    next.headcount = 12
    next.lines = [{ ...next.lines[0], qty: 12 }]
    expect(describePriceChanges(base(), next)).toEqual(['จำนวนผู้เข้าตรวจ 10 → 12 คน'])
  })
})
