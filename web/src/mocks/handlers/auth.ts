// Auth endpoints моки
import { http, HttpResponse } from "msw"

import { db } from "../db"

const API_URL = import.meta.env.VITE_API_URL || "/api/v1"

// Per-endpoint toggles (inherit from VITE_MOCK_AUTH unless explicitly set)
const mockAll = (import.meta.env.VITE_MOCK_AUTH ?? "true") === "true"
const from = (key: string, fallback: boolean) => {
  const v = (import.meta.env as any)[key] as string | undefined
  return v === undefined ? fallback : v === "true"
}

const MOCK = {
  REGISTER: from("VITE_MOCK_AUTH_REGISTER", mockAll),
  LOGIN: from("VITE_MOCK_AUTH_LOGIN", mockAll),
  REFRESH: from("VITE_MOCK_AUTH_REFRESH", mockAll),
  LOGOUT: from("VITE_MOCK_AUTH_LOGOUT", mockAll),
  RESET_REQUEST: from("VITE_MOCK_AUTH_PASSWORD_RESET_REQUEST", mockAll),
  VERIFY_CODE: from("VITE_MOCK_AUTH_VERIFY_CODE", mockAll),
  RESET: from("VITE_MOCK_AUTH_PASSWORD_RESET", mockAll),
}

const hRegister = http.post(`${API_URL}/auth/register`, async ({ request }) => {
  const body = (await request.json()) as { email: string; password: string; timezone: string }
  const existing = db.users.find((u) => u.email === body.email)
  if (existing) {
    return HttpResponse.json(
      { error: { code: "conflict", message: "User already exists" } },
      { status: 409 }
    )
  }
  const user = db.createUser(body.email, body.password, body.timezone)
  return HttpResponse.json({ user_id: user.id, email: user.email }, { status: 201 })
})

const hLogin = http.post(`${API_URL}/auth/login`, async ({ request }) => {
  const body = (await request.json()) as { email: string; password: string }
  const user = db.users.find((u) => u.email === body.email)
  if (!user || user.password !== body.password) {
    return HttpResponse.json(
      { error: { code: "unauthorized", message: "Invalid credentials" } },
      { status: 401 }
    )
  }
  const token = db.createToken(user.id)
  return HttpResponse.json({
    access_token: token,
    refresh_token: `refresh_${token}`,
    token_type: "Bearer",
    expires_in_seconds: 3600,
  })
})

const hRefresh = http.post(`${API_URL}/auth/refresh`, async ({ request }) => {
  const body = (await request.json()) as { refresh_token: string }
  if (!body.refresh_token?.startsWith("refresh_")) {
    return HttpResponse.json(
      { error: { code: "unauthorized", message: "Invalid refresh token" } },
      { status: 401 }
    )
  }
  const token = db.createToken("mock_user_id")
  return HttpResponse.json({
    access_token: token,
    refresh_token: `refresh_${token}`,
    token_type: "Bearer",
    expires_in_seconds: 3600,
  })
})

const hLogout = http.post(`${API_URL}/auth/logout`, () => {
  return HttpResponse.json(null, { status: 204 })
})

const hResetRequest = http.post(`${API_URL}/auth/password/reset-request`, async ({ request }) => {
  const body = (await request.json()) as { email: string }
  const user = db.users.find((u) => u.email === body.email)
  if (!user) {
    return HttpResponse.json(null, { status: 204 })
  }
  const code = db.createResetCode(body.email)
  console.log(`📧 Password reset code sent to ${body.email}: ${code}`)
  return HttpResponse.json(null, { status: 204 })
})

const hVerifyCode = http.post(`${API_URL}/auth/password/verify-code`, async ({ request }) => {
  const body = (await request.json()) as { email: string; code: string }
  const isValid = db.verifyResetCode(body.email, body.code)
  if (!isValid) {
    return HttpResponse.json(
      { error: { code: "bad_request", message: "Неверный или истекший код" } },
      { status: 400 }
    )
  }
  return HttpResponse.json({ verified: true }, { status: 200 })
})

const hReset = http.post(`${API_URL}/auth/password/reset`, async ({ request }) => {
  const body = (await request.json()) as { email: string; code: string; new_password: string }
  const isValid = db.verifyResetCode(body.email, body.code)
  if (!isValid) {
    return HttpResponse.json(
      { error: { code: "bad_request", message: "Неверный или истекший код" } },
      { status: 400 }
    )
  }
  const success = db.resetPassword(body.email, body.new_password)
  if (!success) {
    return HttpResponse.json(
      { error: { code: "not_found", message: "Пользователь не найден" } },
      { status: 404 }
    )
  }
  console.log(`✅ Password reset successful for ${body.email}`)
  return HttpResponse.json(null, { status: 204 })
})

export const authHandlers = [
  ...(MOCK.REGISTER ? [hRegister] : []),
  ...(MOCK.LOGIN ? [hLogin] : []),
  ...(MOCK.REFRESH ? [hRefresh] : []),
  ...(MOCK.LOGOUT ? [hLogout] : []),
  ...(MOCK.RESET_REQUEST ? [hResetRequest] : []),
  ...(MOCK.VERIFY_CODE ? [hVerifyCode] : []),
  ...(MOCK.RESET ? [hReset] : []),
]
