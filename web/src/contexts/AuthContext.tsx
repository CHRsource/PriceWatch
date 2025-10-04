import { createContext, useContext, useState, useCallback } from 'react'
import type { ReactNode } from 'react'

interface AuthTokens {
  accessToken: string
  refreshToken: string
}

interface AuthContextType {
  isAuthenticated: boolean
  accessToken: string | null
  login: (accessToken: string, refreshToken: string) => void
  logout: () => void
}

const AuthContext = createContext<AuthContextType | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [tokens, setTokens] = useState<AuthTokens | null>(() => {
    // Пытаемся восстановить токены из sessionStorage при инициализации
    const savedAccessToken = sessionStorage.getItem('access_token')
    const savedRefreshToken = sessionStorage.getItem('refresh_token')
    
    if (savedAccessToken && savedRefreshToken) {
      return {
        accessToken: savedAccessToken,
        refreshToken: savedRefreshToken,
      }
    }
    
    return null
  })

  const login = useCallback((accessToken: string, refreshToken: string) => {
    const newTokens = { accessToken, refreshToken }
    setTokens(newTokens)
    
    // Сохраняем в sessionStorage для персистентности в рамках сессии браузера
    sessionStorage.setItem('access_token', accessToken)
    sessionStorage.setItem('refresh_token', refreshToken)
  }, [])

  const logout = useCallback(() => {
    setTokens(null)
    sessionStorage.removeItem('access_token')
    sessionStorage.removeItem('refresh_token')
  }, [])

  return (
    <AuthContext.Provider
      value={{
        isAuthenticated: tokens !== null,
        accessToken: tokens?.accessToken ?? null,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider')
  }
  return context
}
