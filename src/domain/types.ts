export type Stage = 'quote' | 'accepted' | 'won' | 'paid' | 'lost'
export type ApprovalStatus = 'none' | 'pending' | 'approved' | 'rejected'
export type Role = 'sales' | 'exec'

export interface Approval {
  status: ApprovalStatus
  by?: string
  at?: string
  note?: string
  /** price fingerprint at decision time; lets us tell if the price changed after approve/reject */
  signature?: string
}

export interface DealLine {
  checkItemId: string
  name: string
  qty: number
  qtyOverridden: boolean
  listPrice: number
  price: number
  cost: number
}

export interface HistoryEntry {
  at: string
  action: string
  from?: Stage
  to?: Stage
  role: Role
  /** display name of the signed-in user (newer entries only) */
  by?: string
  /** what changed, e.g. a price edit */
  detail?: string
}

export interface Deal {
  id: string
  customerId: string
  title: string
  stage: Stage
  /** ISO date; '' = not set yet */
  checkupDate: string
  headcount: number
  salesRep: string
  lines: DealLine[]
  previousDealId?: string
  discount: number
  approval: Approval
  competitorIds: string[]
  lostReason?: string
  lostNote?: string
  winnerCompetitorId?: string
  note?: string
  recallMonths: number
  nextCheckupDate?: string
  reminderDismissed?: boolean
  history: HistoryEntry[]
  createdAt: string
  updatedAt: string
}

export interface Customer {
  id: string
  name: string
  province: string
  address: string
  contactName: string
  phone: string
  email?: string
  note?: string
}

export interface CheckItem {
  id: string
  name: string
  category: string
  price: number
  cost: number
  active: boolean
}

export interface Competitor {
  id: string
  name: string
}

export interface Settings {
  approvalThresholdPct: number
  /** every quote needs an executive decision, regardless of profit (missing = off, for older saved data) */
  requireAllApproval?: boolean
  lostReasons: string[]
  /** names selectable as "เซลล์ผู้ดูแล"; managed on the settings page */
  salesReps: string[]
}

/** Local (in-browser) account. Passwords are stored only as salted SHA-256 hashes. This is demo-grade, not real security. */
export interface User {
  id: string
  username: string
  displayName: string
  role: Role
  /** for sales: the name used in deal.salesRep; this user only sees deals of that rep */
  repName?: string
  salt: string
  passwordHash: string
  active: boolean
}

export interface Db {
  version: number
  customers: Customer[]
  checkItems: CheckItem[]
  competitors: Competitor[]
  deals: Deal[]
  settings: Settings
  users: User[]
}
