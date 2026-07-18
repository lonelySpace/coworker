import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { issueToken } from '@/features/auth/api/authApi'
import {
  clearSession,
  getStoredToken,
  getStoredUserId,
  saveSession,
} from '@/features/auth/model/tokenStorage'

type AuthContextValue = {
  token: string | null
  userId: string | null
  isAuthenticated: boolean
  login: (userId: string) => Promise<void>
  logout: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(() => getStoredToken())
  const [userId, setUserId] = useState<string | null>(() => getStoredUserId())

  const login = useCallback(async (nextUserId: string) => {
    const result = await issueToken(nextUserId.trim())
    saveSession(result.accessToken, result.userId)
    setToken(result.accessToken)
    setUserId(result.userId)
  }, [])

  const logout = useCallback(() => {
    clearSession()
    setToken(null)
    setUserId(null)
  }, [])

  const value = useMemo(
    () => ({
      token,
      userId,
      isAuthenticated: Boolean(token),
      login,
      logout,
    }),
    [token, userId, login, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider')
  }
  return ctx
}
