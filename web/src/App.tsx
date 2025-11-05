import { lazy, type ReactNode, Suspense } from "react"
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom"

import { ROUTES } from "@/app/routes"
import { ThemeProvider } from "@/components/theme-provider"
import { PageLoader } from "@/components/ui/loading-spinner"
import { Toaster } from "@/components/ui/sonner"
import { AuthProvider } from "@/contexts/AuthContext"
import { AuthListener } from "@/features/auth/components/auth-listener"
import { LoginForm } from "@/features/auth/components/login-form"
import { ProtectedRoute } from "@/features/auth/components/protected-route"
import { SignupForm } from "@/features/auth/components/signup-form"
import { QueryProvider } from "@/lib/query/query-provider"

// Lazy-loaded pages
const Dashboard = lazy(() => import("@/app/dashboard/Dashboard"))
const ForgotPasswordPage = lazy(() => import("@/app/forgot-password"))
const NotificationsPage = lazy(() => import("@/app/notifications/Notifications"))
const PriceHistoryPage = lazy(() => import("@/app/price-history/PriceHistory"))
const SettingsPage = lazy(() => import("@/app/settings"))
const AppLayout = lazy(() => import("@/app/AppLayout"))

function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-16">
      <div className="w-full max-w-md">{children}</div>
    </main>
  )
}

function LoginPage() {
  return (
    <AuthLayout>
      <LoginForm />
    </AuthLayout>
  )
}

function SignupPage() {
  return (
    <AuthLayout>
      <SignupForm />
    </AuthLayout>
  )
}

function App() {
  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
      <QueryProvider>
        <BrowserRouter>
          <AuthProvider>
            <AuthListener />
            <Toaster position="top-right" expand={false} richColors closeButton />
            <Suspense fallback={<PageLoader />}>
              <Routes>
                <Route path={ROUTES.ROOT} element={<Navigate to={ROUTES.LOGIN} replace />} />
                <Route path={ROUTES.LOGIN} element={<LoginPage />} />
                <Route path={ROUTES.SIGNUP} element={<SignupPage />} />
                <Route path={ROUTES.FORGOT_PASSWORD} element={<ForgotPasswordPage />} />
                <Route
                  element={
                    <ProtectedRoute>
                      <AppLayout />
                    </ProtectedRoute>
                  }
                >
                  <Route path={ROUTES.DASHBOARD} element={<Dashboard />} />
                  <Route path={ROUTES.NOTIFICATIONS} element={<NotificationsPage />} />
                  <Route path={ROUTES.PRICE_HISTORY} element={<PriceHistoryPage />} />
                  <Route path={ROUTES.SETTINGS} element={<SettingsPage />} />
                </Route>
              </Routes>
            </Suspense>
          </AuthProvider>
        </BrowserRouter>
      </QueryProvider>
    </ThemeProvider>
  )
}
export default App
