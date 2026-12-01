import { describePriceChanges } from '../domain/changes'
import { computeApproval, decide, recomputeQuoteDeals } from '../domain/approval'
import { makeUser, MIN_PASSWORD, verifyLogin } from '../domain/auth'
import { addMonths } from '../domain/dates'
import { priceSignature } from '../domain/money'
import { buildNextRoundDeal } from '../domain/reminders'
import { buildSeed } from '../domain/seed'
import { canMove, moveDeal as moveDealDomain } from '../domain/stages'
import type { LostInfo } from '../domain/stages'
import type { CheckItem, Competitor, Customer, Db, Deal, Role, Settings, Stage, User } from '../domain/types'
import { memorySession } from './persistence'
import type { Persistence, SessionStore } from './persistence'

export type Result = { ok: true } | { ok: false; reason: string }

export interface NewUserInput {
  username: string
  displayName: string
  role: Role
  repName?: string
  password: string
}

export interface Store {
  getDb(): Db
  /** the signed-in user (null when signed out or the account was deactivated/removed) */
  getSession(): User | null
  login(username: string, password: string): Result
  logout(): void
  createUser(input: NewUserInput): Result
  setPassword(userId: string, password: string): Result
  setUserActive(userId: string, active: boolean): Result
  subscribe(fn: () => void): () => void
  newId(prefix: string): string
  saveCustomer(c: Customer): void
  /** executives only, and only for customers with no deals (deals, totals and reminders hang off the customer) */
  deleteCustomer(id: string): Result
  saveCheckItem(i: CheckItem): void
  saveCompetitor(c: Competitor): void
  saveDeal(d: Deal): void
  moveDeal(id: string, to: Stage, lost?: LostInfo): { ok: true } | { ok: false; reason: string }
  decideApproval(id: string, decision: 'approved' | 'rejected', note?: string): void
  saveSettings(s: Settings): void
  dismissReminder(dealId: string): void
  createNextRound(dealId: string): string
  resetDemo(): void
}

function upsert<T extends { id: string }>(list: T[], item: T): T[] {
  return list.some((x) => x.id === item.id) ? list.map((x) => (x.id === item.id ? item : x)) : [...list, item]
}

export function createStore(p: Persistence, today: () => string, session: SessionStore = memorySession()): Store {
  let db: Db = p.load() ?? buildSeed(today())
  p.save(db)
  const listeners = new Set<() => void>()
  const notify = () => listeners.forEach((fn) => fn())

  function commit(next: Db) {
    db = next
    p.save(db)
    notify()
  }
  const getSession = (): User | null => {
    const id = session.get()
    return (id && db.users.find((u) => u.id === id && u.active)) || null
  }
  const fail = (reason: string): Result => ({ ok: false, reason })
  /** account management is for executives only */
  const requireExec = (): Result => (getSession()?.role === 'exec' ? { ok: true } : fail('เฉพาะผู้บริหารจัดการบัญชีผู้ใช้ได้'))
  const passwordError = (pw: string) => (pw.length < MIN_PASSWORD ? `รหัสผ่านต้องยาวอย่างน้อย ${MIN_PASSWORD} ตัวอักษร` : null)
  const findDeal = (id: string) => {
    const d = db.deals.find((x) => x.id === id)
    if (!d) throw new Error(`ไม่พบดีล ${id}`)
    return d
  }
  const patchDeal = (d: Deal) => commit({ ...db, deals: upsert(db.deals, d) })

  /** Saves a deal; the stage can only change through moveDeal, and a locked deal keeps its price. */
  function saveDeal(d: Deal) {
    const existing = db.deals.find((x) => x.id === d.id)
    let next: Deal
    if (existing) {
      if (existing.stage !== 'quote' && priceSignature(existing) !== priceSignature(d)) {
        throw new Error('ดีลที่ออกจากขั้นเสนอราคาแล้วแก้ราคาไม่ได้')
      }
      next = { ...d, stage: existing.stage, approval: existing.approval, history: existing.history }
      const changes = existing.stage === 'quote' ? describePriceChanges(existing, d) : []
      if (changes.length > 0) {
        const me = getSession()
        next.history = [...existing.history, { at: today(), action: 'แก้ราคา/จำนวน', role: me?.role ?? 'sales', by: me?.displayName, detail: changes.join(', ') }]
      }
    } else {
      next = d
    }
    if (next.stage === 'quote') next = { ...next, approval: computeApproval(next, db.settings.approvalThresholdPct, db.settings.requireAllApproval) }
    if (next.stage === 'paid') {
      if (!next.checkupDate) throw new Error('ดีลที่เก็บเงินแล้วต้องมีวันที่ตรวจ')
      next = { ...next, nextCheckupDate: addMonths(next.checkupDate, next.recallMonths) }
    }
    patchDeal({ ...next, updatedAt: today() })
  }

  return {
    getDb: () => db,
    getSession,
    login(username, password) {
      const u = verifyLogin(db.users, username, password)
      if (!u) return fail('ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง')
      session.set(u.id)
      notify()
      return { ok: true }
    },
    logout() {
      session.set(null)
      notify()
    },
    createUser(input) {
      const denied = requireExec()
      if (!denied.ok) return denied
      const username = input.username.trim()
      if (!username) return fail('กรุณากรอกชื่อผู้ใช้')
      if (!input.displayName.trim()) return fail('กรุณากรอกชื่อที่แสดง')
      if (db.users.some((u) => u.username.toLowerCase() === username.toLowerCase())) return fail('ชื่อผู้ใช้นี้ถูกใช้แล้ว')
      const pwErr = passwordError(input.password)
      if (pwErr) return fail(pwErr)
      if (input.role === 'sales' && !input.repName) return fail('บัญชีเซลล์ต้องเลือกชื่อเซลล์ผู้ดูแล')
      const user = makeUser({
        id: `u-${crypto.randomUUID()}`,
        username,
        displayName: input.displayName.trim(),
        role: input.role,
        repName: input.role === 'sales' ? input.repName : undefined,
        password: input.password,
        salt: crypto.randomUUID(),
      })
      commit({ ...db, users: [...db.users, user] })
      return { ok: true }
    },
    setPassword(userId, password) {
      const denied = requireExec()
      if (!denied.ok) return denied
      const pwErr = passwordError(password)
      if (pwErr) return fail(pwErr)
      const u = db.users.find((x) => x.id === userId)
      if (!u) return fail('ไม่พบบัญชีผู้ใช้')
      const next = makeUser({ id: u.id, username: u.username, displayName: u.displayName, role: u.role, repName: u.repName, password, salt: crypto.randomUUID() })
      commit({ ...db, users: db.users.map((x) => (x.id === userId ? { ...next, active: u.active } : x)) })
      return { ok: true }
    },
    setUserActive(userId, active) {
      const denied = requireExec()
      if (!denied.ok) return denied
      const u = db.users.find((x) => x.id === userId)
      if (!u) return fail('ไม่พบบัญชีผู้ใช้')
      if (!active && u.role === 'exec' && !db.users.some((x) => x.id !== userId && x.role === 'exec' && x.active)) {
        return fail('ต้องมีบัญชีผู้บริหารที่ใช้งานอยู่อย่างน้อย 1 บัญชี')
      }
      commit({ ...db, users: db.users.map((x) => (x.id === userId ? { ...x, active } : x)) })
      return { ok: true }
    },
    subscribe(fn) {
      listeners.add(fn)
      return () => void listeners.delete(fn)
    },
    newId: (prefix) => `${prefix}-${crypto.randomUUID()}`,
    saveCustomer: (c) => commit({ ...db, customers: upsert(db.customers, c) }),
    deleteCustomer(id) {
      if (getSession()?.role !== 'exec') return fail('เฉพาะผู้บริหารลบลูกค้าได้')
      if (!db.customers.some((c) => c.id === id)) return fail('ไม่พบลูกค้า')
      if (db.deals.some((d) => d.customerId === id)) return fail('ลบไม่ได้ เพราะลูกค้ารายนี้มีดีลอยู่')
      commit({ ...db, customers: db.customers.filter((c) => c.id !== id) })
      return { ok: true }
    },
    saveCheckItem(i) {
      if (getSession()?.role !== 'exec') throw new Error('เฉพาะผู้บริหารแก้ไขรายการตรวจได้')
      commit({ ...db, checkItems: upsert(db.checkItems, i) })
    },
    saveCompetitor: (c) => commit({ ...db, competitors: upsert(db.competitors, c) }),
    saveDeal,
    moveDeal(id, to, lost) {
      const deal = findDeal(id)
      const check = canMove(deal, to)
      if (!check.ok) return check
      if (to === 'lost' && !lost?.reason) return { ok: false, reason: 'ต้องระบุเหตุผลที่แพ้' }
      patchDeal(
        moveDealDomain(deal, to, { nowIso: today(), role: getSession()?.role ?? 'sales', thresholdPct: db.settings.approvalThresholdPct, requireAll: db.settings.requireAllApproval, lost }),
      )
      return { ok: true }
    },
    decideApproval(id, decision, note) {
      const me = getSession()
      if (!me || me.role !== 'exec') throw new Error('เฉพาะผู้บริหารอนุมัติราคาได้')
      patchDeal(decide(findDeal(id), decision, me.displayName, note, today()))
    },
    saveSettings(s) {
      const changed = s.approvalThresholdPct !== db.settings.approvalThresholdPct || !!s.requireAllApproval !== !!db.settings.requireAllApproval
      commit({ ...db, settings: s, deals: changed ? recomputeQuoteDeals(db.deals, s.approvalThresholdPct, s.requireAllApproval) : db.deals })
    },
    dismissReminder: (dealId) => patchDeal({ ...findDeal(dealId), reminderDismissed: true }),
    createNextRound(dealId) {
      const id = `d-${crypto.randomUUID()}`
      saveDeal(buildNextRoundDeal(findDeal(dealId), db.checkItems, today(), id))
      return id
    },
    resetDemo: () => commit(buildSeed(today())),
  }
}
