import { getReminders } from '../domain/reminders'
import { buildSeed } from '../domain/seed'
import { line, makeDeal } from '../domain/testUtils'
import type { Db } from '../domain/types'
import { localStoragePersistence, memorySession } from './persistence'
import { createStore } from './store'
import type { Persistence } from './persistence'

const TODAY = '2026-11-30'

function memory(initial: Db | null = null): Persistence & { saved: Db | null; saves: number } {
  const p = {
    saved: initial,
    saves: 0,
    load: () => p.saved,
    save: (db: Db) => {
      p.saved = db
      p.saves++
    },
  }
  return p
}
const fresh = () => createStore(memory(), () => TODAY)

describe('localStoragePersistence', () => {
  const mk = (raw: string | null) => {
    const data = new Map<string, string>()
    if (raw !== null) data.set('k', raw)
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => data.get(k) ?? null,
      setItem: (k: string, v: string) => void data.set(k, v),
    })
    return localStoragePersistence('k')
  }
  afterEach(() => vi.unstubAllGlobals())

  it('returns null for missing, corrupt and old-version data', () => {
    expect(mk(null).load()).toBeNull()
    expect(mk('{bad json').load()).toBeNull()
    expect(mk(JSON.stringify({ ...buildSeed(TODAY), version: -1 })).load()).toBeNull()
  })
  it('returns null when the version matches but the shape is incomplete', () => {
    expect(mk(JSON.stringify({ version: buildSeed(TODAY).version })).load()).toBeNull()
    const seed = buildSeed(TODAY)
    delete (seed.deals[0] as Partial<(typeof seed.deals)[0]>).competitorIds
    expect(mk(JSON.stringify(seed)).load()).toBeNull()
  })
  it('rejects a db saved before accounts existed', () => {
    const seed = buildSeed(TODAY)
    delete (seed as Partial<typeof seed>).users
    expect(mk(JSON.stringify(seed)).load()).toBeNull()
  })
  it('rejects a db saved before sales reps lived in settings', () => {
    const seed = buildSeed(TODAY)
    delete (seed.settings as Partial<typeof seed.settings>).salesReps
    expect(mk(JSON.stringify(seed)).load()).toBeNull()
  })
  it('round-trips a valid db', () => {
    const p = mk(null)
    const db = buildSeed(TODAY)
    p.save(db)
    expect(p.load()).toEqual(db)
  })
  it('a store started on corrupt data falls back to the seed', () => {
    const s = createStore(mk('{bad json'), () => TODAY)
    expect(s.getDb().deals.length).toBeGreaterThan(0)
  })
})

describe('accounts', () => {
  const freshWithSession = () => {
    const session = memorySession()
    const p = memory()
    return { s: createStore(p, () => TODAY, session), session, p }
  }

  it('login stores the session; logout clears it; the session survives a new store on the same storage', () => {
    const { s, session, p } = freshWithSession()
    expect(s.getSession()).toBeNull()
    expect(s.login('admin', 'admin1234')).toEqual({ ok: true })
    expect(s.getSession()?.role).toBe('exec')
    expect(session.get()).toBe(s.getSession()!.id)
    expect(createStore(p, () => TODAY, session).getSession()?.username).toBe('admin') // like a page reload
    s.logout()
    expect(s.getSession()).toBeNull()
    expect(session.get()).toBeNull()
  })

  it('a wrong password or an unknown user fails with a reason and no session', () => {
    const { s } = freshWithSession()
    const r = s.login('admin', 'nope')
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.reason.length).toBeGreaterThan(0)
    expect(s.login('ghost', 'admin1234').ok).toBe(false)
    expect(s.getSession()).toBeNull()
  })

  it('creating accounts needs an exec session, a unique username and a long enough password', () => {
    const { s } = freshWithSession()
    const input = { username: 'newrep', displayName: 'เซลล์ใหม่', role: 'sales' as const, repName: 'สมชาย ใจดี', password: 'secret12' }
    expect(s.createUser(input).ok).toBe(false) // nobody logged in
    s.login('sales1', 'sales1234')
    expect(s.createUser(input).ok).toBe(false) // sales
    s.logout()
    s.login('admin', 'admin1234')
    expect(s.createUser({ ...input, username: 'ADMIN' }).ok).toBe(false) // duplicate, case-insensitive
    expect(s.createUser({ ...input, password: '123' }).ok).toBe(false)
    expect(s.createUser(input)).toEqual({ ok: true })
    s.logout()
    expect(s.login('newrep', 'secret12')).toEqual({ ok: true })
    expect(s.getSession()?.repName).toBe('สมชาย ใจดี')
  })

  it('cannot deactivate the last active exec; deactivating the signed-in user signs them out', () => {
    const { s } = freshWithSession()
    s.login('admin', 'admin1234')
    const adminId = s.getSession()!.id
    expect(s.setUserActive(adminId, false).ok).toBe(false)
    const sales = s.getDb().users.find((u) => u.role === 'sales')!
    expect(s.setUserActive(sales.id, false)).toEqual({ ok: true })
    s.logout()
    expect(s.login(sales.username, 'sales1234').ok).toBe(false)
  })

  it('setPassword changes the login password (exec only, minimum length)', () => {
    const { s } = freshWithSession()
    const sales = s.getDb().users.find((u) => u.role === 'sales')!
    s.login(sales.username, 'sales1234')
    expect(s.setPassword(sales.id, 'brandnew1').ok).toBe(false) // sales cannot
    s.logout()
    s.login('admin', 'admin1234')
    expect(s.setPassword(sales.id, 'abc').ok).toBe(false)
    expect(s.setPassword(sales.id, 'brandnew1')).toEqual({ ok: true })
    s.logout()
    expect(s.login(sales.username, 'sales1234').ok).toBe(false)
    expect(s.login(sales.username, 'brandnew1').ok).toBe(true)
  })

  it('only an exec session can approve or reject a price', () => {
    const { s } = freshWithSession()
    const p = s.getDb().deals.find((d) => d.approval.status === 'pending')!
    expect(() => s.decideApproval(p.id, 'approved')).toThrow() // nobody
    s.login('sales1', 'sales1234')
    expect(() => s.decideApproval(p.id, 'approved')).toThrow() // sales
    s.logout()
    s.login('admin', 'admin1234')
    expect(() => s.decideApproval(p.id, 'approved')).not.toThrow()
  })

  it('only an exec session can add, edit or switch off check items', () => {
    const { s } = freshWithSession()
    const item = { ...s.getDb().checkItems[0] }
    expect(() => s.saveCheckItem({ ...item, active: false })).toThrow() // nobody
    s.login('sales1', 'sales1234')
    expect(() => s.saveCheckItem({ ...item, price: item.price + 1 })).toThrow() // sales
    expect(s.getDb().checkItems[0]).toEqual(item)
    s.logout()
    s.login('admin', 'admin1234')
    s.saveCheckItem({ ...item, active: false })
    expect(s.getDb().checkItems[0].active).toBe(false)
  })

  it('deleteCustomer: executives only, and only customers without deals', () => {
    const { s } = freshWithSession()
    s.saveCustomer({ id: 'cX', name: 'ลูกค้าทดสอบ', province: '', address: '', contactName: '', phone: '' })
    expect(s.deleteCustomer('cX').ok).toBe(false) // nobody signed in
    s.login('sales1', 'sales1234')
    expect(s.deleteCustomer('cX').ok).toBe(false) // sales
    s.logout()
    s.login('admin', 'admin1234')
    const withDeals = s.getDb().deals[0].customerId
    expect(s.deleteCustomer(withDeals).ok).toBe(false)
    expect(s.getDb().customers.some((c) => c.id === withDeals)).toBe(true)
    expect(s.deleteCustomer('cX')).toEqual({ ok: true })
    expect(s.getDb().customers.some((c) => c.id === 'cX')).toBe(false)
  })

  it('history records the role of the signed-in user', () => {
    const { s } = freshWithSession()
    s.login('sales1', 'sales1234')
    const d = s.getDb().deals.find((x) => x.stage === 'accepted')!
    s.moveDeal(d.id, 'won')
    expect(s.getDb().deals.find((x) => x.id === d.id)!.history.at(-1)!.role).toBe('sales')
  })

  it('resetDemo keeps the signed-in exec signed in', () => {
    const { s } = freshWithSession()
    s.login('admin', 'admin1234')
    s.resetDemo()
    expect(s.getSession()?.username).toBe('admin')
  })
})

describe('store', () => {
  it('seeds and persists on first start; notifies subscribers; saves on change', () => {
    const p = memory()
    const s = createStore(p, () => TODAY)
    expect(p.saved).not.toBeNull()
    const before = p.saves
    let calls = 0
    s.subscribe(() => calls++)
    s.saveSettings({ ...s.getDb().settings, approvalThresholdPct: 25 })
    expect(calls).toBe(1)
    expect(p.saves).toBe(before + 1)
    expect(s.getDb().settings.approvalThresholdPct).toBe(25)
  })

  it('newId gives unique prefixed ids', () => {
    const s = fresh()
    const a = s.newId('d')
    expect(a.startsWith('d-')).toBe(true)
    expect(s.newId('d')).not.toBe(a)
  })

  it('a blocked move returns ok:false and changes nothing', () => {
    const s = fresh()
    const pending = s.getDb().deals.find((d) => d.approval.status === 'pending')!
    const snapshot = JSON.stringify(s.getDb())
    const r = s.moveDeal(pending.id, 'accepted')
    expect(r.ok).toBe(false)
    expect(JSON.stringify(s.getDb())).toBe(snapshot)
  })

  it('a valid move updates the stage', () => {
    const s = fresh()
    const d = s.getDb().deals.find((x) => x.stage === 'accepted')!
    expect(s.moveDeal(d.id, 'won')).toEqual({ ok: true })
    expect(s.getDb().deals.find((x) => x.id === d.id)!.stage).toBe('won')
  })

  it('moving to lost needs a reason and stores it', () => {
    const s = fresh()
    const d = s.getDb().deals.find((x) => x.stage === 'accepted')!
    s.moveDeal(d.id, 'lost', { reason: 'ราคาสูงกว่า', winnerCompetitorId: 'x1' })
    expect(s.getDb().deals.find((x) => x.id === d.id)).toMatchObject({ stage: 'lost', lostReason: 'ราคาสูงกว่า' })
  })

  it('saveDeal throws when the price of a locked (non-quote) deal changes, but allows notes', () => {
    const s = fresh()
    const won = s.getDb().deals.find((d) => d.stage === 'won')!
    expect(() => s.saveDeal({ ...won, discount: won.discount + 100 })).toThrow()
    s.saveDeal({ ...won, note: 'หมายเหตุใหม่' })
    expect(s.getDb().deals.find((d) => d.id === won.id)!.note).toBe('หมายเหตุใหม่')
  })

  it('editing the checkup date or recall months of a paid deal moves its next check-up date', () => {
    const s = fresh()
    const paid = s.getDb().deals.find((d) => d.stage === 'paid')!
    s.saveDeal({ ...paid, checkupDate: '2026-03-01', recallMonths: 6 })
    expect(s.getDb().deals.find((d) => d.id === paid.id)!.nextCheckupDate).toBe('2026-09-01')
    expect(() => s.saveDeal({ ...paid, checkupDate: '' })).toThrow()
  })

  it('saveDeal recomputes approval for quote deals', () => {
    const s = fresh()
    const d = makeDeal({ id: 'new1', lines: [line({ price: 1000, cost: 900 })] })
    s.saveDeal(d)
    expect(s.getDb().deals.find((x) => x.id === 'new1')!.approval.status).toBe('pending')
  })

  it('decideApproval records the decision', () => {
    const s = fresh()
    s.login('admin', 'admin1234')
    const p = s.getDb().deals.find((d) => d.approval.status === 'pending')!
    s.decideApproval(p.id, 'approved', 'ok')
    expect(s.getDb().deals.find((d) => d.id === p.id)!.approval).toMatchObject({ status: 'approved', note: 'ok', by: s.getSession()!.displayName })
    expect(s.moveDeal(p.id, 'accepted').ok).toBe(true)
  })

  it('changing the threshold re-evaluates quote deals only', () => {
    const s = fresh()
    s.saveSettings({ ...s.getDb().settings, requireAllApproval: false })
    s.saveDeal(makeDeal({ id: 'q30', lines: [line({ price: 1000, cost: 700 })] })) // 30%
    s.saveDeal(makeDeal({ id: 'a30', stage: 'accepted', lines: [line({ price: 1000, cost: 700 })] }))
    expect(s.getDb().deals.find((d) => d.id === 'q30')!.approval.status).toBe('none')
    s.saveSettings({ ...s.getDb().settings, approvalThresholdPct: 40 })
    expect(s.getDb().deals.find((d) => d.id === 'q30')!.approval.status).toBe('pending')
    expect(s.getDb().deals.find((d) => d.id === 'a30')!.approval.status).toBe('none')
  })

  it('require-all makes every quote pending (even high profit) and only quotes', () => {
    const s = fresh()
    s.saveSettings({ ...s.getDb().settings, requireAllApproval: false })
    s.saveDeal(makeDeal({ id: 'q30', lines: [line({ price: 1000, cost: 700 })] }))
    s.saveDeal(makeDeal({ id: 'a30', stage: 'accepted', lines: [line({ price: 1000, cost: 700 })] }))
    expect(s.getDb().deals.find((d) => d.id === 'q30')!.approval.status).toBe('none')
    s.saveSettings({ ...s.getDb().settings, requireAllApproval: true })
    expect(s.getDb().deals.find((d) => d.id === 'q30')!.approval.status).toBe('pending')
    expect(s.getDb().deals.find((d) => d.id === 'a30')!.approval.status).toBe('none')
    s.saveSettings({ ...s.getDb().settings, requireAllApproval: false })
    expect(s.getDb().deals.find((d) => d.id === 'q30')!.approval.status).toBe('none')
  })

  it('sales reps can be added and removed; existing deals keep their rep name', () => {
    const s = fresh()
    const reps = s.getDb().settings.salesReps
    s.saveSettings({ ...s.getDb().settings, salesReps: [...reps, 'วิภา ใหม่'] })
    expect(s.getDb().settings.salesReps).toContain('วิภา ใหม่')
    const used = s.getDb().deals[0].salesRep
    s.saveSettings({ ...s.getDb().settings, salesReps: s.getDb().settings.salesReps.filter((r) => r !== used) })
    expect(s.getDb().deals[0].salesRep).toBe(used)
  })

  it('dismissReminder removes it from reminders', () => {
    const s = fresh()
    const [r] = getReminders(s.getDb().deals, TODAY)
    s.dismissReminder(r.dealId)
    expect(getReminders(s.getDb().deals, TODAY).some((x) => x.dealId === r.dealId)).toBe(false)
  })

  it('createNextRound makes a quote deal and silences the old reminder', () => {
    const s = fresh()
    const before = getReminders(s.getDb().deals, TODAY)
    const id = s.createNextRound(before[0].dealId)
    const nd = s.getDb().deals.find((d) => d.id === id)!
    expect(nd).toMatchObject({ stage: 'quote', previousDealId: before[0].dealId })
    expect(getReminders(s.getDb().deals, TODAY)).toHaveLength(before.length - 1)
  })

  it('resetDemo restores the seed', () => {
    const s = fresh()
    s.saveCustomer({ id: 'zz', name: 'x', province: 'x', address: '', contactName: '', phone: '' })
    s.resetDemo()
    expect(s.getDb().customers.some((c) => c.id === 'zz')).toBe(false)
    expect(s.getDb().deals).toEqual(buildSeed(TODAY).deals)
  })
})
