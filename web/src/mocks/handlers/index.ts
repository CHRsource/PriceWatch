// Центральный файл со всеми mock handlers
import { authHandlers } from "./auth"
import { notificationsHandlers } from "./notifications"
import { sourcesHandlers } from "./sources"
import { userHandlers } from "./user"
import { watchItemsHandlers } from "./watch-items"

const mockAuth = (import.meta.env.VITE_MOCK_AUTH ?? "true") === "true"
const mockWatch = (import.meta.env.VITE_MOCK_WATCH_ITEMS ?? "true") === "true"
const mockNotif = (import.meta.env.VITE_MOCK_NOTIFICATIONS ?? "true") === "true"
const mockSources = (import.meta.env.VITE_MOCK_SOURCES ?? "true") === "true"
const mockUser = (import.meta.env.VITE_MOCK_USER ?? "true") === "true"

export const handlers = [
  ...(mockAuth ? authHandlers : []),
  ...(mockWatch ? watchItemsHandlers : []),
  ...(mockNotif ? notificationsHandlers : []),
  ...(mockSources ? sourcesHandlers : []),
  ...(mockUser ? userHandlers : []),
]
