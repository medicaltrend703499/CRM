// One button pair, one card style, one radius scale (rounded-lg controls, rounded-xl cards).
const focus = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700'
const base =
  'inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg px-4 py-2 text-sm font-medium transition active:translate-y-px disabled:cursor-not-allowed disabled:opacity-50 sm:min-h-9 ' +
  focus

export const btn = `${base} bg-teal-700 text-white hover:bg-teal-800`
export const btn2 = `${base} border border-slate-300 bg-white text-slate-700 hover:bg-slate-50`

export const input =
  'min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20 disabled:bg-slate-100 disabled:text-slate-500 sm:min-h-9'

export const card = 'rounded-xl border border-slate-200 bg-white shadow-sm'
export const cardLink = `${card} transition hover:-translate-y-0.5 hover:shadow-md ${focus}`

export const th = 'px-3 py-2 text-left text-xs font-medium text-slate-500 whitespace-nowrap'
export const td = 'px-3 py-2 text-sm whitespace-nowrap'
export const link = 'text-teal-700 underline-offset-2 hover:underline'
export const h1 = 'text-xl font-bold text-slate-900'
