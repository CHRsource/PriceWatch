// Auth endpoints моки
import { http, HttpResponse } from 'msw'
import { db } from '../db'

const API_URL = import.meta.env.VITE_API_URL || '/api/v1'

export const authHandlers = [
  // POST /auth/register
  http.post(`${API_URL}/auth/register`, async ({ request }) => {
    const body = await request.json() as { email: string; password: string; timezone: string }
    
    // Проверка на существующего пользователя
    const existing = db.users.find(u => u.email === body.email)
    if (existing) {
      return HttpResponse.json(
        { error: { code: 'conflict', message: 'User already exists' } },
        { status: 409 }
      )
    }

    const user = db.createUser(body.email, body.password, body.timezone)
    return HttpResponse.json({ user_id: user.id, email: user.email }, { status: 201 })
  }),

  // POST /auth/login
  http.post(`${API_URL}/auth/login`, async ({ request }) => {
    const body = await request.json() as { email: string; password: string }
    
    const user = db.users.find(u => u.email === body.email)
    if (!user || user.password !== body.password) {
      return HttpResponse.json(
        { error: { code: 'unauthorized', message: 'Invalid credentials' } },
        { status: 401 }
      )
    }

    const token = db.createToken(user.id)
    return HttpResponse.json({
      access_token: token,
      refresh_token: `refresh_${token}`,
      token_type: 'Bearer',
      expires_in_seconds: 3600,
    })
  }),

  // POST /auth/refresh
  http.post(`${API_URL}/auth/refresh`, async ({ request }) => {
    const body = await request.json() as { refresh_token: string }
    
    if (!body.refresh_token?.startsWith('refresh_')) {
      return HttpResponse.json(
        { error: { code: 'unauthorized', message: 'Invalid refresh token' } },
        { status: 401 }
      )
    }

    const token = db.createToken('mock_user_id')
    return HttpResponse.json({
      access_token: token,
      refresh_token: `refresh_${token}`,
      token_type: 'Bearer',
      expires_in_seconds: 3600,
    })
  }),

  // POST /auth/logout
  http.post(`${API_URL}/auth/logout`, () => {
    return HttpResponse.json(null, { status: 204 })
  }),

  // POST /auth/password/reset-request
  http.post(`${API_URL}/auth/password/reset-request`, () => {
    return HttpResponse.json(null, { status: 204 })
  }),

  // POST /auth/password/reset
  http.post(`${API_URL}/auth/password/reset`, () => {
    return HttpResponse.json(null, { status: 204 })
  }),
]
