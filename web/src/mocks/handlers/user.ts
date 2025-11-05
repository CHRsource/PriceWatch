// User/profile endpoints моки
import { http, HttpResponse } from "msw"

import { db } from "../db"

const API_URL = import.meta.env.VITE_API_URL || "/api/v1"

export const userHandlers = [
  // GET /me - Return current user profile
  http.get(`${API_URL}/me`, () => {
    const user = db.users[0] // Берем первого пользователя как текущего

    if (!user) {
      return HttpResponse.json({ error: "User not found" }, { status: 404 })
    }

    return HttpResponse.json({
      user_id: user.id,
      email: user.email,
      timezone: user.timezone,
      name: user.name,
      quotas: {
        max_watch_items: 50,
        max_manual_checks_per_day: 20,
      },
    })
  }),

  // PATCH /me - Update user profile with validation
  http.patch(`${API_URL}/me`, async ({ request }) => {
    const user = db.users[0]

    if (!user) {
      return HttpResponse.json({ error: "User not found" }, { status: 404 })
    }

    let body: { timezone?: string; name?: string }

    try {
      body = (await request.json()) as { timezone?: string; name?: string }
    } catch {
      return HttpResponse.json({ error: "Invalid JSON payload" }, { status: 400 })
    }

    // Validate payload
    if (body.name !== undefined) {
      if (typeof body.name !== "string") {
        return HttpResponse.json({ error: "Name must be a string" }, { status: 400 })
      }
      if (body.name.length > 100) {
        return HttpResponse.json({ error: "Name cannot exceed 100 characters" }, { status: 400 })
      }
    }

    if (body.timezone !== undefined) {
      if (typeof body.timezone !== "string") {
        return HttpResponse.json({ error: "Timezone must be a string" }, { status: 400 })
      }
      if (body.timezone.length === 0) {
        return HttpResponse.json({ error: "Timezone cannot be empty" }, { status: 400 })
      }
    }

    // Persist changes to mock database
    if (body.timezone !== undefined) {
      user.timezone = body.timezone
    }
    if (body.name !== undefined) {
      user.name = body.name
    }

    // Return updated profile
    return HttpResponse.json({
      user_id: user.id,
      email: user.email,
      timezone: user.timezone,
      name: user.name,
      quotas: {
        max_watch_items: 50,
        max_manual_checks_per_day: 20,
      },
    })
  }),

  // DELETE /me - Soft delete user account
  http.delete(`${API_URL}/me`, () => {
    const user = db.users[0]

    if (!user) {
      return HttpResponse.json({ error: "User not found" }, { status: 404 })
    }

    // Return 204 No Content as per API specification
    return new HttpResponse(null, { status: 204 })
  }),
]
