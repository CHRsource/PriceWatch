// Notifications endpoints моки
import { http, HttpResponse } from 'msw'
import { db } from '../db'

const API_URL = import.meta.env.VITE_API_URL || '/api/v1'

export const notificationsHandlers = [
    // GET /notifications
    http.get(`${API_URL}/notifications`, () => {
        return HttpResponse.json({
            notifications: db.notifications,
            total: db.notifications.length,
        })
    }),

    // GET /notifications/prefs
    http.get(`${API_URL}/notifications/prefs`, () => {
        return HttpResponse.json({
            channels: { email: true, telegram: false },
            quiet_hours: { from: '22:00', to: '08:00' },
            anti_jitter: { min_change_percent: 3, min_interval_hours: 6 },
        })
    }),

    // PATCH /notifications/prefs
    http.patch(`${API_URL}/notifications/prefs`, async ({ request }) => {
        const body = await request.json()
        return HttpResponse.json(body)
    }),

    // POST /notifications/test
    http.post(`${API_URL}/notifications/test`, () => {
        return HttpResponse.json(null, { status: 202 })
    }),

    // POST /notifications/email/verify
    http.post(`${API_URL}/notifications/email/verify`, () => {
        return HttpResponse.json(null, { status: 204 })
    }),

    // POST /notifications/email/confirm
    http.post(`${API_URL}/notifications/email/confirm`, () => {
        return HttpResponse.json(null, { status: 200 })
    }),

    // POST /integrations/telegram/link
    http.post(`${API_URL}/integrations/telegram/link`, () => {
        return HttpResponse.json({
            link_url: 'https://t.me/pricewatch_bot?start=abc123',
            token: 'abc123',
            expires_in: 600,
        })
    }),
]
