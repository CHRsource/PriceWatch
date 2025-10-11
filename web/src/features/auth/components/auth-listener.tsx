import { useEffect } from "react"
import { useNavigate } from "react-router-dom"

import { ROUTES } from "@/app/routes"
import { useAuth } from "@/contexts/AuthContext"
import { AUTH_FAILURE_EVENT } from "@/lib/api"

/**
 * Component that listens for authentication failures
 * and handles logout + navigation
 */
export function AuthListener() {
  const navigate = useNavigate()
  const { logout, isAuthenticated } = useAuth()

  useEffect(() => {
    const handleAuthFailure = () => {
      logout()
      navigate(ROUTES.LOGIN, { replace: true })
    }

    window.addEventListener(AUTH_FAILURE_EVENT, handleAuthFailure)

    return () => {
      window.removeEventListener(AUTH_FAILURE_EVENT, handleAuthFailure)
    }
  }, [logout, navigate, isAuthenticated])

  return null
}
