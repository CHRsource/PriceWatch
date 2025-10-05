import { lazy, type ReactNode, Suspense } from "react"
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom"

import { ROUTES } from "@/app/routes"
import { AuthListener } from "@/components/auth-listener"
import { LoginForm } from "@/components/login-form"
import { ProtectedRoute } from "@/components/ProtectedRoute"
import { SignupForm } from "@/components/signup-form"
import { ThemeProvider } from "@/components/theme-provider"
import { PageLoader } from "@/components/ui/loading-spinner"
import { AuthProvider } from "@/contexts/AuthContext"
import { QueryProvider } from "@/lib/query/query-provider"

// Lazy-loaded pages
const Dashboard = lazy(() => import("@/app/dashboard/Dashboard"))
const ForgotPasswordPage = lazy(() => import("@/app/forgot-password"))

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
            <Suspense fallback={<PageLoader />}>
              <Routes>
                <Route path={ROUTES.ROOT} element={<Navigate to={ROUTES.LOGIN} replace />} />
                <Route path={ROUTES.LOGIN} element={<LoginPage />} />
                <Route path={ROUTES.SIGNUP} element={<SignupPage />} />
                <Route path={ROUTES.FORGOT_PASSWORD} element={<ForgotPasswordPage />} />
                <Route
                  path={ROUTES.DASHBOARD}
                  element={
                    <ProtectedRoute>
                      <Dashboard />
                    </ProtectedRoute>
                  }
                />
              </Routes>
            </Suspense>
          </AuthProvider>
        </BrowserRouter>
      </QueryProvider>
    </ThemeProvider>
  )
}
export default App
