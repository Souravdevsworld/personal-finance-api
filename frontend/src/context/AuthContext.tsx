import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { authApi } from '../api'
import { setUnauthorizedHandler, tokenStore } from '../api/client'

interface AuthState {
  token: string | null
  email: string | null
  isAuthenticated: boolean
  loading: boolean
  notice: string | null
  clearNotice: () => void
  login: (email: string, password: string) => Promise<void>
  register: (email: string, password: string) => Promise<void>
  logout: () => void
}

const Ctx = createContext<AuthState | null>(null)
const EMAIL_KEY = 'pf_email'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(null)
  const [email, setEmail] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [notice, setNotice] = useState<string | null>(null)

  const logout = useCallback(() => {
    tokenStore.clear()
    localStorage.removeItem(EMAIL_KEY)
    setToken(null)
    setEmail(null)
  }, [])

  const clearNotice = useCallback(() => setNotice(null), [])

  useEffect(() => {
    setUnauthorizedHandler(() => {
      logout()
      setNotice('Your session has expired. Please log in again.')
    })
  }, [logout])

  // Restore session and verify token against /api/auth/me
  useEffect(() => {
    const saved = tokenStore.get()
    if (!saved) {
      setLoading(false)
      return
    }
    setToken(saved)
    setEmail(localStorage.getItem(EMAIL_KEY))
    setLoading(false)

    authApi
      .me()
      .then((user) => {
        setEmail(user.email)
        localStorage.setItem(EMAIL_KEY, user.email)
      })
      .catch(() => {
        // 401 handler clears session automatically; ignore transient network errors
      })
  }, [])

  const login = useCallback(async (e: string, p: string) => {
    const cleanEmail = e.trim()
    const t = await authApi.login(cleanEmail, p)
    tokenStore.set(t.access_token)
    localStorage.setItem(EMAIL_KEY, cleanEmail)
    setToken(t.access_token)
    setEmail(cleanEmail)
    setNotice(null)
  }, [])

  const register = useCallback(async (e: string, p: string) => {
    await authApi.register(e.trim(), p)
  }, [])

  const value = useMemo(
    () => ({
      token,
      email,
      isAuthenticated: !!token,
      loading,
      notice,
      clearNotice,
      login,
      register,
      logout,
    }),
    [token, email, loading, notice, clearNotice, login, register, logout],
  )
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export const useAuth = () => {
  const c = useContext(Ctx)
  if (!c) throw new Error('useAuth must be used inside AuthProvider')
  return c
}
