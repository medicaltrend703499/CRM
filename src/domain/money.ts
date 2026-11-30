import type { Deal } from './types'

export interface Money {
  listTotal: number
  subtotal: number
  discount: number
  value: number
  cost: number
  profit: number
  profitPct: number
}

type Priced = Pick<Deal, 'lines' | 'discount'>

export function calcMoney(deal: Priced): Money {
  let listTotal = 0
  let subtotal = 0
  let cost = 0
  for (const l of deal.lines) {
    listTotal += l.listPrice * l.qty
    subtotal += l.price * l.qty
    cost += l.cost * l.qty
  }
  const discount = Math.min(Math.max(deal.discount || 0, 0), subtotal)
  const value = subtotal - discount
  const profit = value - cost
  return { listTotal, subtotal, discount, value, cost, profit, profitPct: value === 0 ? 0 : (profit / value) * 100 }
}

export function syncLineQty(deal: Deal, headcount: number): Deal {
  return {
    ...deal,
    headcount,
    lines: deal.lines.map((l) => (l.qtyOverridden ? l : { ...l, qty: headcount })),
  }
}

export function priceSignature(deal: Priced): string {
  return deal.lines.map((l) => `${l.checkItemId}:${l.qty}:${l.price}`).join('|') + `|d${deal.discount}`
}
