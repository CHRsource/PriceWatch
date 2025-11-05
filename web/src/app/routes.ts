/**
 * Application route constants
 * Centralized route definitions to avoid magic strings
 */

export const ROUTES = {
  ROOT: "/",
  LOGIN: "/login",
  SIGNUP: "/signup",
  FORGOT_PASSWORD: "/forgot-password",
  DASHBOARD: "/dashboard",
  NOTIFICATIONS: "/notifications",
  PRICE_HISTORY: "/price-history",
  SETTINGS: "/settings",
} as const

export type RouteKey = keyof typeof ROUTES
export type RouteValue = (typeof ROUTES)[RouteKey]
