import { calcMoney, priceSignature, syncLineQty } from './money'
import { line, makeDeal } from './testUtils'

const A = line({ checkItemId: 'a', qty: 10, listPrice: 500, price: 450, cost: 300 })
const B = line({ checkItemId: 'b', qty: 10, listPrice: 200, price: 200, cost: 100 })

describe('calcMoney', () => {
  it('computes the spec example', () => {
    const m = calcMoney({ lines: [A, B], discount: 500 })
    expect(m.listTotal).toBe(7000)
    expect(m.subtotal).toBe(6500)
    expect(m.value).toBe(6000)
    expect(m.cost).toBe(4000)
    expect(m.profit).toBe(2000)
    expect(m.profitPct).toBeCloseTo(33.33, 2)
  })
  it('no lines gives zeros, not NaN', () => {
    const m = calcMoney({ lines: [], discount: 0 })
    expect(m).toMatchObject({ listTotal: 0, subtotal: 0, value: 0, cost: 0, profit: 0, profitPct: 0 })
  })
  it('clamps a discount larger than the subtotal so value is 0', () => {
    expect(calcMoney({ lines: [A, B], discount: 99999 }).value).toBe(0)
  })
  it('treats a negative discount as 0', () => {
    expect(calcMoney({ lines: [A, B], discount: -50 }).value).toBe(6500)
  })
})

describe('syncLineQty', () => {
  it('changes only lines that were not overridden', () => {
    const d = makeDeal({ lines: [line({ checkItemId: 'a', qty: 10 }), line({ checkItemId: 'b', qty: 3, qtyOverridden: true })] })
    const out = syncLineQty(d, 20)
    expect(out.headcount).toBe(20)
    expect(out.lines.map((l) => l.qty)).toEqual([20, 3])
  })
})

describe('priceSignature', () => {
  it('changes when a price changes but not when a note changes', () => {
    const d = makeDeal({ lines: [A] })
    expect(priceSignature({ ...d, lines: [{ ...A, price: 400 }] })).not.toBe(priceSignature(d))
    expect(priceSignature({ ...d, note: 'x' } as typeof d)).toBe(priceSignature(d))
  })
})
