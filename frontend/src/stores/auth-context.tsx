import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import * as apiAuth from '@/lib/api/auth'
import type { User } from '@/lib/api/types'
import {
  clearStoredAuth,
  persistAuth,
  readStoredAuth,
  type StoredAuth,
} from '@/stores/auth-storage'

interface AuthContextValue {
  user: User | null
  token: string | null
  isLoading: boolean
  isAdmin: boolean
  login: (email: string, password: string, rememberMe: boolean) => Promise<void>
  register: (username: string, email: string, password: string) => Promise<void>
  logout: () => void
  setUser: (u: User | null) => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

function rememberExpiryIso(): string {
  return new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString()
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(() => readStoredAuth()?.token ?? null)
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(() => Boolean(readStoredAuth()?.token))

  useEffect(() => {
    if (!token) {
      return
    }
    let cancelled = false
    apiAuth
      .me()
      .then((u) => {
        if (!cancelled) setUser(u)
      })
      .catch(() => {
        if (!cancelled) {
          clearStoredAuth()
          setToken(null)
          setUser(null)
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [token])

  const login = useCallback(async (email: string, password: string, rememberMe: boolean) => {
    const res = await apiAuth.login({ email, password, rememberMe })
    const stored: StoredAuth = {
      token: res.token,
      userId: res.user.id,
      rememberMe,
      expiresAt: rememberMe ? rememberExpiryIso() : null,
    }
    persistAuth(stored)
    setToken(res.token)
    setUser(res.user)
  }, [])

  const register = useCallback(
    async (username: string, email: string, password: string) => {
      const res = await apiAuth.register({ username, email, password })
      const stored: StoredAuth = {
        token: res.token,
        userId: res.user.id,
        rememberMe: false,
        expiresAt: null,
      }
      persistAuth(stored)
      setToken(res.token)
      setUser(res.user)
    },
    [],
  )

  const logout = useCallback(() => {
    clearStoredAuth()
    setToken(null)
    setUser(null)
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      token,
      isLoading,
      isAdmin: user?.role === 'admin',
      login,
      register,
      logout,
      setUser,
    }),
    [user, token, isLoading, login, register, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components -- hook colocated with provider
export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
