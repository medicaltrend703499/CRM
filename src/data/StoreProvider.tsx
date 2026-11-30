import { createContext, useContext, useMemo, useState, useSyncExternalStore } from 'react'
import type { ReactNode } from 'react'
import { visibleDeals } from '../domain/auth'
import { todayIso } from '../domain/dates'
import type { Db, User } from '../domain/types'
import { localStoragePersistence, localStorageSession } from './persistence'
import { createStore } from './store'
import type { Store } from './store'

const Ctx = createContext<Store | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [store] = useState(() => createStore(localStoragePersistence(), () => todayIso(), localStorageSession()))
  return <Ctx.Provider value={store}>{children}</Ctx.Provider>
}

export function useStore(): Store {
  const s = useContext(Ctx)
  if (!s) throw new Error('StoreProvider missing')
  return s
}

export function useSession(): User | null {
  const s = useStore()
  return useSyncExternalStore(s.subscribe, s.getSession)
}

/** The data the signed-in user may see: a sales user's deals are limited to their own rep name. */
export function useDb(): Db {
  const s = useStore()
  const db = useSyncExternalStore(s.subscribe, s.getDb)
  const me = useSession()
  return useMemo(() => (me?.role === 'sales' ? { ...db, deals: visibleDeals(db.deals, me) } : db), [db, me])
}

export function useToday(): string {
  return todayIso()
}
