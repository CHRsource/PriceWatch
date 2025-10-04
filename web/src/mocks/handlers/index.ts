// Центральный файл со всеми mock handlers
import { authHandlers } from './auth'
import { watchItemsHandlers } from './watch-items'
import { notificationsHandlers } from './notifications'
import { sourcesHandlers } from './sources'
import { userHandlers } from './user'

export const handlers = [
  ...authHandlers,
  ...watchItemsHandlers,
  ...notificationsHandlers,
  ...sourcesHandlers,
  ...userHandlers,
]
