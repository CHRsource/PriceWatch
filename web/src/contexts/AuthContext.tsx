import type { ReactNode } from "react"
import { createContext, useCallback, useContext, useEffect, useState } from "react"

import type { UserProfile } from "@/lib/api"
import { userAPI } from "@/lib/api"

interface AuthTokens {
  accessToken: string
  refreshToken: string
}

interface AuthContextType {
  isAuthenticated: boolean
  isInitializing: boolean
  accessToken: string | null
  user: UserProfile | null
  login: (accessToken: string, refreshToken: string) => void
  logout: () => void
  refreshUser: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [isInitializing, setIsInitializing] = useState(true)
  const [tokens, setTokens] = useState<AuthTokens | null>(null)
  const [user, setUser] = useState<UserProfile | null>(null)

  const refreshUser = useCallback(async () => {
    try {
      const profile = await userAPI.getProfile()
      setUser(profile)
    } catch (error) {
      console.error("Failed to fetch user profile:", error)
      setUser(null)
    }
  }, [])

  useEffect(() => {
    // Восстанавливаем токены из sessionStorage при монтировании
    const savedAccessToken = sessionStorage.getItem("access_token")
    const savedRefreshToken = sessionStorage.getItem("refresh_token")

    if (savedAccessToken && savedRefreshToken) {
      setTokens({
        accessToken: savedAccessToken,
        refreshToken: savedRefreshToken,
      })
      // Загружаем данные пользователя
      refreshUser()
    }

    setIsInitializing(false)
  }, [refreshUser])

  const login = useCallback(
    (accessToken: string, refreshToken: string) => {
      const newTokens = { accessToken, refreshToken }
      setTokens(newTokens)

      // Сохраняем в sessionStorage для персистентности в рамках сессии браузера
      sessionStorage.setItem("access_token", accessToken)
      sessionStorage.setItem("refresh_token", refreshToken)

      // Загружаем данные пользователя после входа
      refreshUser()
    },
    [refreshUser]
  )

  const logout = useCallback(() => {
    setTokens(null)
    setUser(null)
    sessionStorage.removeItem("access_token")
    sessionStorage.removeItem("refresh_token")
  }, [])

  return (
    <AuthContext.Provider
      value={{
        isAuthenticated: tokens !== null,
        isInitializing,
        accessToken: tokens?.accessToken ?? null,
        user,
        login,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider")
  }
  return context
}
