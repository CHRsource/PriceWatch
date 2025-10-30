// MSW setup для browser и node окружений
import { setupWorker } from "msw/browser"

import { handlers } from "./handlers"

// Browser worker для development
export const worker = setupWorker(...handlers)

// Функция для запуска моков
export async function startMockServer() {
  if (import.meta.env.DEV) {
    return worker.start({
      // Разрешать непрослушанные запросы идти на реальный API, чтобы частично отключать моки
      onUnhandledRequest: "bypass",
    })
  }
}
