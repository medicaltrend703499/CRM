import { computeApproval } from './approval'
import { verifyLogin } from './auth'
import { calcDashboard } from './dashboard'
import { getReminders } from './reminders'
import { buildSeed, DB_VERSION, SALES_REPS } from './seed'
import { STAGES } from './stages'

const TODAY = '2026-11-30'
const db = buildSeed(TODAY)

describe('buildSeed', () => {
  it('has the volumes the spec asks for', () => {
    expect(db.version).toBe(DB_VERSION)
    expect(db.checkItems.length).toBeGreaterThanOrEqual(15)
    expect(db.customers.length).toBeGreaterThanOrEqual(15)
    expect(db.customers.length).toBeLessThanOrEqual(20)
    expect(db.deals.length).toBeGreaterThanOrEqual(22)
    expect(db.deals.length).toBeLessThanOrEqual(36)
    expect(db.competitors.length).toBeGreaterThanOrEqual(4)
    expect(db.competitors.length).toBeLessThanOrEqual(5)
    expect(SALES_REPS.length).toBeGreaterThanOrEqual(3)
  })
  it('keeps the list of sales reps in settings and every deal uses one of them', () => {
    expect(db.settings.salesReps.length).toBeGreaterThanOrEqual(3)
    for (const d of db.deals) expect(db.settings.salesReps).toContain(d.salesRep)
  })
  it('has demo accounts: one exec and one sales login per rep, all able to sign in', () => {
    expect(verifyLogin(db.users, 'admin', 'admin1234')?.role).toBe('exec')
    for (const rep of db.settings.salesReps) {
      const u = db.users.find((x) => x.repName === rep)
      expect(u?.role, rep).toBe('sales')
      expect(verifyLogin(db.users, u!.username, 'sales1234'), rep).not.toBeNull()
    }
    expect(new Set(db.users.map((u) => u.username.toLowerCase())).size).toBe(db.users.length)
  })
  it('covers every stage', () => {
    for (const s of STAGES) expect(db.deals.some((d) => d.stage === s)).toBe(true)
  })
  it('has several lost deals, each with a reason', () => {
    const lost = db.deals.filter((d) => d.stage === 'lost')
    expect(lost.length).toBeGreaterThanOrEqual(3)
    expect(lost.length).toBeLessThanOrEqual(12)
    expect(lost.every((d) => d.lostReason)).toBe(true)
  })
  it('has at least 2 pending approvals and exactly 1 rejected', () => {
    expect(db.deals.filter((d) => d.approval.status === 'pending').length).toBeGreaterThanOrEqual(2)
    expect(db.deals.filter((d) => d.approval.status === 'rejected').length).toBe(1)
  })
  it('has upcoming and overdue reminders relative to today', () => {
    const r = getReminders(db.deals, TODAY)
    expect(r.filter((x) => !x.overdue).length).toBeGreaterThanOrEqual(3)
    expect(r.filter((x) => x.overdue).length).toBeGreaterThanOrEqual(1)
  })
  it('stays relative to the date it is built for', () => {
    const later = getReminders(buildSeed('2027-06-15').deals, '2027-06-15')
    expect(later.filter((x) => !x.overdue).length).toBeGreaterThanOrEqual(3)
  })
  it('always has money collected this year, even early in the year', () => {
    for (const today of ['2026-11-30', '2027-02-10']) {
      expect(calcDashboard(buildSeed(today), today).collectedThisYear).toBeGreaterThan(0)
    }
  })
  it('every stored approval matches computeApproval', () => {
    for (const d of db.deals) {
      expect(computeApproval(d, db.settings.approvalThresholdPct, d.stage === 'quote' && db.settings.requireAllApproval).status, d.id).toBe(d.approval.status)
    }
  })
  it('every paid deal has dates; every deal refers to real customers and items', () => {
    for (const d of db.deals) {
      expect(db.customers.some((c) => c.id === d.customerId)).toBe(true)
      for (const l of d.lines) expect(db.checkItems.some((i) => i.id === l.checkItemId)).toBe(true)
      if (d.stage === 'paid') expect(d.checkupDate && d.nextCheckupDate).toBeTruthy()
    }
  })
})
