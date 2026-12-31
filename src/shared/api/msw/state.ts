import { resetUsersDb } from './db/usersDb'
import type { User } from './factories/user'
import { makeUser } from './factories/user'

const STORAGE_KEY = 'msw:state:me'

let me: User = loadFromStorage() ?? makeUser()

function isUser(value: unknown): value is User {
  return (
    typeof value === 'object' &&
    value !== null &&
    'id' in value &&
    typeof value.id === 'string' &&
    'name' in value &&
    typeof value.name === 'string' &&
    'email' in value &&
    typeof value.email === 'string' &&
    'createdAt' in value &&
    typeof value.createdAt === 'string'
  )
}

function loadFromStorage(): User | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const saved: unknown = JSON.parse(raw)
    return isUser(saved) ? saved : null
  } catch {
    return null
  }
}

function saveToStorage() {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(me))
  } catch {
    // ignore
  }
}

export function getMe(): User {
  return me
}

export function patchMe(patch: Partial<User>): User {
  me = { ...me, ...patch }
  saveToStorage()
  return me
}

export function setMe(next: User): User {
  me = next
  saveToStorage()
  return me
}

export function resetMswState(): void {
  me = makeUser({ id: '1' })
  saveToStorage()
  resetUsersDb(40)
}
