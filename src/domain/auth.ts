import { sha256 } from './hash'
import type { Deal, Role, User } from './types'

export const MIN_PASSWORD = 6

export function hashPassword(password: string, salt: string): string {
  return sha256(`${salt}:${password}`)
}

export function makeUser(input: {
  id: string
  username: string
  displayName: string
  role: Role
  repName?: string
  password: string
  salt: string
}): User {
  const { password, ...rest } = input
  return { ...rest, username: rest.username.trim(), passwordHash: hashPassword(password, rest.salt), active: true }
}

export function verifyLogin(users: User[], username: string, password: string): User | null {
  const name = username.trim().toLowerCase()
  const u = users.find((x) => x.active && x.username.toLowerCase() === name)
  return u && u.passwordHash === hashPassword(password, u.salt) ? u : null
}

/** Executives see every deal; a sales user sees only deals of their own rep name; nobody logged in sees nothing. */
export function visibleDeals(deals: Deal[], user: User | null): Deal[] {
  if (!user) return []
  if (user.role === 'exec') return deals
  return user.repName ? deals.filter((d) => d.salesRep === user.repName) : []
}
