import { DB_VERSION } from '../domain/seed'
import type { Db } from '../domain/types'

/** Swap this to move to a real database (e.g. Supabase): the rest of the app only talks to the store. */
export interface Persistence {
  load(): Db | null
  save(db: Db): void
}

/** Remembers which user id is signed in (kept apart from the db so the session never travels with the data). */
export interface SessionStore {
  get(): string | null
  set(userId: string | null): void
}

export function memorySession(initial: string | null = null): SessionStore {
  let id = initial
  return { get: () => id, set: (v) => void (id = v) }
}

export function localStorageSession(key = 'crm-session'): SessionStore {
  return {
    get() {
      try {
        return localStorage.getItem(key)
      } catch {
        return null
      }
    },
    set(userId) {
      try {
        if (userId) localStorage.setItem(key, userId)
        else localStorage.removeItem(key)
      } catch {
        // shortcut: if storage is blocked the user just has to sign in again after a reload
      }
    },
  }
}

const isArr = Array.isArray

/** Minimal shape check so a half-written or older db falls back to the seed instead of crashing the first render. */
function isDb(x: unknown): x is Db {
  const db = x as Db
  return (
    !!db &&
    db.version === DB_VERSION &&
    isArr(db.customers) &&
    isArr(db.checkItems) &&
    isArr(db.competitors) &&
    isArr(db.deals) &&
    !!db.settings &&
    isArr(db.settings.lostReasons) &&
    isArr(db.settings.salesReps) &&
    isArr(db.users) &&
    db.users.every((u) => !!u && typeof u.username === 'string' && typeof u.passwordHash === 'string' && typeof u.salt === 'string') &&
    db.deals.every((d) => !!d && isArr(d.lines) && isArr(d.competitorIds) && isArr(d.history) && !!d.approval)
  )
}

export function localStoragePersistence(key = 'crm-mvp'): Persistence {
  return {
    load() {
      try {
        const raw = localStorage.getItem(key)
        if (!raw) return null
        const db: unknown = JSON.parse(raw)
        return isDb(db) ? db : null
      } catch {
        return null
      }
    },
    save(db) {
      try {
        localStorage.setItem(key, JSON.stringify(db))
      } catch {
        // shortcut: quota/private mode only loses persistence, the in-memory demo keeps working
      }
    },
  }
}
