const AUTH_KEY = 'premier_blog_auth'

export interface StoredAuth {
  token: string
  userId: string
  rememberMe: boolean
  expiresAt: string | null
}

function storageFor(remember: boolean): Storage {
  return remember ? localStorage : sessionStorage
}

export function persistAuth(state: StoredAuth): void {
  const primary = storageFor(state.rememberMe)
  const other = state.rememberMe ? sessionStorage : localStorage
  other.removeItem(AUTH_KEY)
  primary.setItem(AUTH_KEY, JSON.stringify(state))
}

export function readStoredAuth(): StoredAuth | null {
  const fromLocal = localStorage.getItem(AUTH_KEY)
  const fromSession = sessionStorage.getItem(AUTH_KEY)
  const raw = fromLocal ?? fromSession
  if (!raw) return null
  try {
    const parsed = JSON.parse(raw) as StoredAuth
    if (parsed.expiresAt) {
      if (new Date(parsed.expiresAt) < new Date()) {
        clearStoredAuth()
        return null
      }
    }
    return parsed
  } catch {
    return null
  }
}

export function clearStoredAuth(): void {
  localStorage.removeItem(AUTH_KEY)
  sessionStorage.removeItem(AUTH_KEY)
}

export function getStoredToken(): string | null {
  return readStoredAuth()?.token ?? null
}
