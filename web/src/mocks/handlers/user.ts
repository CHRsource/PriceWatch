// User/profile endpoints моки
import { http, HttpResponse } from 'msw'
import { db } from '../db'

const API_URL = import.meta.env.VITE_API_URL || '/api/v1'

export const userHandlers = [
    // GET /me
    http.get(`${API_URL}/me`, () => {
        const user = db.users[0] // Берем первого пользователя как текущего

        return HttpResponse.json({
            user_id: user.id,
            email: user.email,
            timezone: user.timezone,
            quotas: {
                max_watch_items: 50,
                max_manual_checks_per_day: 20,
            },
        })
    }),

    // PATCH /me
    http.patch(`${API_URL}/me`, async ({ request }) => {
        const body = await request.json() as { timezone?: string; name?: string }
        const user = db.users[0]

        Object.assign(user, body)

        return HttpResponse.json({
            user_id: user.id,
            email: user.email,
            timezone: user.timezone,
            name: body.name,
            quotas: {
                max_watch_items: 50,
                max_manual_checks_per_day: 20,
            },
        })
    }),

    // DELETE /me
    http.delete(`${API_URL}/me`, () => {
        return HttpResponse.json(null, { status: 202 })
    }),
]
