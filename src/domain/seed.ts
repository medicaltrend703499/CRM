import { computeApproval } from './approval'
import { makeUser } from './auth'
import { addDays, addMonths } from './dates'
import { priceSignature } from './money'
import type { Approval, CheckItem, Competitor, Customer, Db, Deal, Stage, User } from './types'

export const DB_VERSION = 4

/** default reps in the demo data; the live list is db.settings.salesReps */
export const SALES_REPS = ['สมชาย ใจดี', 'สุภาพร แสงทอง', 'ธนากร วงศ์ไทย', 'วิมล รักงาน']

const LOST_REASONS = ['ราคาสูงกว่า', 'คู่แข่งมีความสัมพันธ์เดิม', 'วันตรวจไม่ตรง', 'ลูกค้ายกเลิกงบ', 'อื่นๆ']

const CHECK_ITEMS: CheckItem[] = (
  [
    ['ตรวจร่างกายทั่วไป', 'ตรวจร่างกาย', 300, 150],
    ['ตรวจความสมบูรณ์ของเลือด (CBC)', 'ตรวจเลือด', 200, 80],
    ['น้ำตาลในเลือด', 'ตรวจเลือด', 80, 25],
    ['ไขมันในเลือด', 'ตรวจเลือด', 250, 90],
    ['การทำงานของตับ', 'ตรวจเลือด', 300, 110],
    ['การทำงานของไต', 'ตรวจเลือด', 280, 100],
    ['เอกซเรย์ปอด', 'รังสีวิทยา', 350, 150],
    ['สมรรถภาพการได้ยิน', 'อาชีวอนามัย', 250, 120],
    ['สมรรถภาพปอด', 'อาชีวอนามัย', 300, 140],
    ['สมรรถภาพการมองเห็น', 'อาชีวอนามัย', 150, 60],
    ['ตรวจปัสสาวะ', 'ตรวจปัสสาวะ', 100, 35],
    ['คลื่นไฟฟ้าหัวใจ (EKG)', 'ตรวจหัวใจ', 400, 180],
    ['ตรวจมะเร็งปากมดลูก', 'ตรวจสตรี', 600, 300],
    ['สารเคมีในปัสสาวะ (อาชีวอนามัย)', 'อาชีวอนามัย', 500, 260],
    ['ไวรัสตับอักเสบบี', 'ตรวจเลือด', 350, 150],
    ['วัคซีนไข้หวัดใหญ่', 'วัคซีน', 650, 400],
  ] as const
).map(([name, category, price, cost], i) => ({
  id: `k${String(i + 1).padStart(2, '0')}`,
  name,
  category,
  price,
  cost,
  active: true,
}))

const CUSTOMERS: Customer[] = (
  [
    ['บริษัท สยามแพ็กเกจจิ้ง จำกัด', 'สมุทรปราการ', 'คุณวิภา รัตนชัย'],
    ['โรงงานเหล็กไทยรุ่งเรือง', 'ชลบุรี', 'คุณประเสริฐ มั่นคง'],
    ['บริษัท อีสเทิร์นพลาสติก จำกัด', 'ระยอง', 'คุณนภา พงษ์สุวรรณ'],
    ['บริษัท เจริญชัยโลจิสติกส์ จำกัด', 'กรุงเทพมหานคร', 'คุณอนันต์ ศรีสวัสดิ์'],
    ['โรงพยาบาลสัตว์เมืองเหนือ', 'เชียงใหม่', 'คุณสุดา วัฒนา'],
    ['บริษัท ภาคใต้ฟู้ดส์ จำกัด', 'สงขลา', 'คุณกมล ทองดี'],
    ['บริษัท อีสานการเกษตร จำกัด', 'ขอนแก่น', 'คุณพรทิพย์ แก้วมณี'],
    ['โรงแรมริมโขงแกรนด์', 'หนองคาย', 'คุณชัยวัฒน์ บุญเรือง'],
    ['บริษัท นครสิ่งทอ จำกัด', 'นครราชสีมา', 'คุณมาลี จันทร์เพ็ญ'],
    ['บริษัท ตะวันออกเซรามิก จำกัด', 'ฉะเชิงเทรา', 'คุณธีรพงษ์ สุขสันต์'],
    ['โรงเรียนนานาชาติแสงทอง', 'ปทุมธานี', 'คุณรัตนา ใจเย็น'],
    ['บริษัท อันดามันทัวร์ จำกัด', 'ภูเก็ต', 'คุณวรวุฒิ ชูศรี'],
    ['บริษัท เหนือมีดี ก่อสร้าง จำกัด', 'ลำปาง', 'คุณปิยะ อินทร์แก้ว'],
    ['บริษัท กลางเมืองไอที จำกัด', 'นนทบุรี', 'คุณศิริพร เลิศล้ำ'],
    ['โรงงานน้ำตาลภาคกลาง', 'สุพรรณบุรี', 'คุณบุญช่วย พึ่งพา'],
    ['บริษัท ไทยอิเล็กทรอนิกส์เทค จำกัด', 'อยุธยา', 'คุณจิรายุ ธรรมรักษ์'],
    ['บริษัท ชายฝั่งประมง จำกัด', 'สมุทรสาคร', 'คุณนิตยา ทะเลทอง'],
    ['บริษัท ลานนาเฟอร์นิเจอร์ จำกัด', 'เชียงราย', 'คุณเกรียงศักดิ์ ป่าไม้'],
  ] as const
).map(([name, province, contactName], i) => ({
  id: `c${String(i + 1).padStart(2, '0')}`,
  name,
  province,
  address: `ต.ตัวอย่าง อ.เมือง จ.${province}`,
  contactName,
  phone: `เบอร์ตัวอย่าง ${i + 1}`,
}))

const COMPETITORS: Competitor[] = ['เมดิแคร์ เซอร์วิส', 'ไลฟ์เช็ก คลินิก', 'เฮลท์พลัส ตรวจสุขภาพ', 'ซีเนียร์แล็บ', 'โมบายล์เมดิคอล'].map(
  (name, i) => ({ id: `x${i + 1}`, name }),
)

type Pkg = 'basic' | 'occ' | 'full' | 'vax'
const PACKAGES: Record<Pkg, { title: string; items: string[] }> = {
  basic: { title: 'ตรวจสุขภาพประจำปี', items: ['k01', 'k02', 'k03', 'k04', 'k11'] },
  occ: { title: 'ตรวจอาชีวอนามัย', items: ['k01', 'k07', 'k08', 'k09', 'k10'] },
  full: { title: 'ตรวจสุขภาพแบบครบชุด', items: ['k01', 'k02', 'k04', 'k05', 'k06', 'k07', 'k12'] },
  vax: { title: 'ฉีดวัคซีนไข้หวัดใหญ่', items: ['k16', 'k01'] },
}

interface Spec {
  id: number
  cust: number
  stage: Stage
  pkg: Pkg
  heads: number
  /** price factor against catalogue price (low value pushes profit under the approval threshold) */
  pf?: number
  discount?: number
  /** checkup date offset in days from today (not used for paid; see nextDue) */
  checkup?: number
  /** paid only: days from today until the next check-up is due */
  nextDue?: number
  approval?: 'approved' | 'rejected'
  competitors?: number[]
  lost?: { reason: string; winner?: number; note?: string }
}

const SPECS: Spec[] = [
  // เสนอราคา
  { id: 1, cust: 1, stage: 'quote', pkg: 'basic', heads: 120, checkup: 40, competitors: [1] },
  { id: 2, cust: 2, stage: 'quote', pkg: 'occ', heads: 80, checkup: 35 },
  { id: 3, cust: 3, stage: 'quote', pkg: 'full', heads: 60, pf: 0.5, checkup: 50, competitors: [2, 3] },
  { id: 4, cust: 4, stage: 'quote', pkg: 'occ', heads: 200, pf: 0.5, checkup: 60 },
  { id: 5, cust: 5, stage: 'quote', pkg: 'basic', heads: 150, pf: 0.45, checkup: 45, approval: 'rejected', competitors: [4] },
  { id: 6, cust: 6, stage: 'quote', pkg: 'full', heads: 90, pf: 0.5, checkup: 55, approval: 'approved', competitors: [1] },
  // ตอบรับ
  { id: 7, cust: 7, stage: 'accepted', pkg: 'basic', heads: 100, checkup: 20 },
  { id: 8, cust: 8, stage: 'accepted', pkg: 'occ', heads: 60, discount: 2000, checkup: 28, competitors: [2] },
  { id: 9, cust: 9, stage: 'accepted', pkg: 'full', heads: 40, checkup: 15 },
  { id: 10, cust: 10, stage: 'accepted', pkg: 'vax', heads: 150, checkup: 10 },
  // ปิดดีล
  { id: 11, cust: 11, stage: 'won', pkg: 'basic', heads: 80, checkup: 7, competitors: [3] },
  { id: 12, cust: 12, stage: 'won', pkg: 'occ', heads: 110, checkup: 14 },
  { id: 13, cust: 13, stage: 'won', pkg: 'full', heads: 50, discount: 1500, checkup: 3 },
  { id: 14, cust: 1, stage: 'won', pkg: 'vax', heads: 90, checkup: 21 },
  // เก็บเงิน (รอบตรวจถัดไปตาม nextDue)
  { id: 15, cust: 14, stage: 'paid', pkg: 'basic', heads: 70, nextDue: 5 },
  { id: 16, cust: 15, stage: 'paid', pkg: 'occ', heads: 90, nextDue: 12 },
  { id: 17, cust: 16, stage: 'paid', pkg: 'full', heads: 45, nextDue: 25 },
  { id: 18, cust: 17, stage: 'paid', pkg: 'basic', heads: 130, nextDue: -14 },
  { id: 19, cust: 18, stage: 'paid', pkg: 'occ', heads: 55, nextDue: 150 },
  { id: 20, cust: 2, stage: 'paid', pkg: 'vax', heads: 100, checkup: -70 },
  { id: 21, cust: 3, stage: 'paid', pkg: 'basic', heads: 60, nextDue: 200 },
  { id: 22, cust: 14, stage: 'paid', pkg: 'basic', heads: 65, nextDue: -360 }, // รอบเก่าของลูกค้าเดียวกับ 15
  { id: 27, cust: 5, stage: 'paid', pkg: 'full', heads: 35, checkup: -7 }, // เก็บเงินล่าสุด: การ์ด "ยอดเก็บเงินแล้ว" ไม่เป็น ฿0 ช่วงต้นปี
  // แพ้
  { id: 23, cust: 4, stage: 'lost', pkg: 'basic', heads: 100, checkup: -30, lost: { reason: 'ราคาสูงกว่า', winner: 1 }, competitors: [1] },
  { id: 24, cust: 6, stage: 'lost', pkg: 'occ', heads: 70, checkup: -20, lost: { reason: 'คู่แข่งมีความสัมพันธ์เดิม', winner: 2 }, competitors: [2] },
  { id: 25, cust: 8, stage: 'lost', pkg: 'full', heads: 30, checkup: -45, lost: { reason: 'วันตรวจไม่ตรง', note: 'ลูกค้าขอเลื่อนเป็นปีหน้า' } },
  { id: 26, cust: 10, stage: 'lost', pkg: 'vax', heads: 120, checkup: -10, lost: { reason: 'ลูกค้ายกเลิกงบ', winner: 1 }, competitors: [1, 5] },
  { id: 28, cust: 1, stage: 'lost', pkg: 'basic', heads: 90, checkup: -25, lost: { reason: 'ราคาสูงกว่า', winner: 3 }, competitors: [3] },
  { id: 29, cust: 3, stage: 'lost', pkg: 'occ', heads: 75, checkup: -40, lost: { reason: 'ราคาสูงกว่า', winner: 1 }, competitors: [1, 2] },
  { id: 30, cust: 5, stage: 'lost', pkg: 'full', heads: 50, checkup: -15, lost: { reason: 'ราคาสูงกว่า', winner: 2 }, competitors: [2] },
  { id: 31, cust: 7, stage: 'lost', pkg: 'basic', heads: 110, checkup: -55, lost: { reason: 'ราคาสูงกว่า', winner: 4 }, competitors: [4, 1] },
  { id: 32, cust: 9, stage: 'lost', pkg: 'occ', heads: 60, checkup: -35, lost: { reason: 'คู่แข่งมีความสัมพันธ์เดิม', winner: 3 }, competitors: [3] },
  { id: 33, cust: 11, stage: 'lost', pkg: 'vax', heads: 80, checkup: -18, lost: { reason: 'วันตรวจไม่ตรง', note: 'วันตรวจชนกับช่วงปิดบัญชี' } },
  { id: 34, cust: 12, stage: 'lost', pkg: 'basic', heads: 70, checkup: -60, lost: { reason: 'ลูกค้ายกเลิกงบ' } },
  { id: 35, cust: 13, stage: 'lost', pkg: 'full', heads: 40, checkup: -12, lost: { reason: 'อื่นๆ', note: 'ลูกค้าตรวจกับโรงพยาบาลในเครือ' } },
]

const pad = (n: number, w = 2) => String(n).padStart(w, '0')

function buildDeal(s: Spec, today: string, items: CheckItem[]): Deal {
  const pkg = PACKAGES[s.pkg]
  const pf = s.pf ?? 1
  let checkupDate: string
  let nextCheckupDate: string | undefined
  if (s.stage === 'paid' && s.nextDue !== undefined) {
    nextCheckupDate = addDays(today, s.nextDue)
    checkupDate = addMonths(nextCheckupDate, -12)
  } else {
    checkupDate = addDays(today, s.checkup ?? 30)
    if (s.stage === 'paid') nextCheckupDate = addMonths(checkupDate, 12)
  }
  const createdAt = addDays(today, -60 - s.id)
  const base: Deal = {
    id: `d${pad(s.id)}`,
    customerId: `c${pad(s.cust)}`,
    title: pkg.title,
    stage: s.stage,
    checkupDate,
    headcount: s.heads,
    salesRep: SALES_REPS[s.id % SALES_REPS.length],
    lines: pkg.items.map((id) => {
      const it = items.find((i) => i.id === id)!
      return { checkItemId: id, name: it.name, qty: s.heads, qtyOverridden: false, listPrice: it.price, price: Math.round(it.price * pf), cost: it.cost }
    }),
    discount: s.discount ?? 0,
    approval: { status: 'none' },
    competitorIds: (s.competitors ?? []).map((n) => `x${n}`),
    recallMonths: 12,
    nextCheckupDate,
    history: [{ at: createdAt, action: 'สร้างดีล', role: 'sales' }],
    createdAt,
    updatedAt: createdAt,
  }
  if (s.lost) {
    base.lostReason = s.lost.reason
    base.lostNote = s.lost.note
    base.winnerCompetitorId = s.lost.winner ? `x${s.lost.winner}` : undefined
  }
  let approval: Approval = computeApproval(base, 20, base.stage === 'quote') // require-all applies to quotes only; later stages are never pending
  if (s.approval) {
    approval = { status: s.approval, by: 'ผู้บริหาร', at: addDays(today, -3), note: s.approval === 'approved' ? 'อนุมัติเพื่อรักษาลูกค้า' : 'กำไรต่ำเกินไป', signature: priceSignature(base) }
  }
  return { ...base, approval }
}

export function buildSeed(today: string): Db {
  return {
    version: DB_VERSION,
    customers: CUSTOMERS.map((c) => ({ ...c })),
    checkItems: CHECK_ITEMS.map((i) => ({ ...i })),
    competitors: COMPETITORS.map((c) => ({ ...c })),
    deals: SPECS.map((s) => buildDeal(s, today, CHECK_ITEMS)),
    settings: { approvalThresholdPct: 20, requireAllApproval: true, lostReasons: [...LOST_REASONS], salesReps: [...SALES_REPS] },
    users: buildSeedUsers(),
  }
}

/** Demo accounts (shown on the login page): admin / admin1234 and sales1.. / sales1234. */
export const DEMO_EXEC = { username: 'admin', password: 'admin1234' }
export const DEMO_SALES_PASSWORD = 'sales1234'

function buildSeedUsers(): User[] {
  return [
    makeUser({ id: 'u-admin', username: DEMO_EXEC.username, displayName: 'ผู้บริหาร', role: 'exec', password: DEMO_EXEC.password, salt: 'seed-admin' }),
    ...SALES_REPS.map((rep, i) =>
      makeUser({ id: `u-sales${i + 1}`, username: `sales${i + 1}`, displayName: rep, role: 'sales', repName: rep, password: DEMO_SALES_PASSWORD, salt: `seed-sales${i + 1}` }),
    ),
  ]
}
