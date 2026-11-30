import { hashPassword, makeUser, MIN_PASSWORD, verifyLogin, visibleDeals } from './auth'
import { makeDeal } from './testUtils'

const admin = makeUser({ id: 'u1', username: 'admin', displayName: 'ผู้บริหาร', role: 'exec', password: 'admin1234', salt: 's1' })
const somchai = makeUser({ id: 'u2', username: 'Somchai', displayName: 'สมชาย', role: 'sales', repName: 'สมชาย ใจดี', password: 'pass1234', salt: 's2' })
const users = [admin, somchai]

describe('makeUser / hashPassword', () => {
  it('never stores the plain password and salts the hash', () => {
    expect(JSON.stringify(admin)).not.toContain('admin1234')
    expect(admin.passwordHash).toBe(hashPassword('admin1234', 's1'))
    expect(hashPassword('x', 'a')).not.toBe(hashPassword('x', 'b'))
  })
  it('exposes a minimum password length', () => expect(MIN_PASSWORD).toBeGreaterThanOrEqual(6))
})

describe('verifyLogin', () => {
  it('accepts the right password, ignoring username case and surrounding spaces', () => {
    expect(verifyLogin(users, ' admin ', 'admin1234')?.id).toBe('u1')
    expect(verifyLogin(users, 'somchai', 'pass1234')?.id).toBe('u2')
  })
  it('rejects a wrong password or unknown user', () => {
    expect(verifyLogin(users, 'admin', 'wrong')).toBeNull()
    expect(verifyLogin(users, 'nobody', 'admin1234')).toBeNull()
  })
  it('rejects an inactive account', () => {
    expect(verifyLogin([{ ...admin, active: false }], 'admin', 'admin1234')).toBeNull()
  })
})

describe('visibleDeals', () => {
  const deals = [makeDeal({ id: 'a', salesRep: 'สมชาย ใจดี' }), makeDeal({ id: 'b', salesRep: 'สุภาพร แสงทอง' })]
  it('exec sees everything', () => expect(visibleDeals(deals, admin)).toHaveLength(2))
  it('sales sees only the deals of their own rep name', () => {
    expect(visibleDeals(deals, somchai).map((d) => d.id)).toEqual(['a'])
  })
  it('nobody logged in sees nothing; a sales user without a rep name sees nothing', () => {
    expect(visibleDeals(deals, null)).toEqual([])
    expect(visibleDeals(deals, { ...somchai, repName: undefined })).toEqual([])
  })
})
