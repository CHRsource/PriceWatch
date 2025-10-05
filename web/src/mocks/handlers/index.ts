// Центральный файл со всеми mock handlers
import { authHandlers } from "./auth"
import { notificationsHandlers } from "./notifications"
import { sourcesHandlers } from "./sources"
import { userHandlers } from "./user"
import { watchItemsHandlers } from "./watch-items"

export const handlers = [
  ...authHandlers,
  ...watchItemsHandlers,
  ...notificationsHandlers,
  ...sourcesHandlers,
  ...userHandlers,
]
