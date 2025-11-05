import "./index.css"
import "@/lib/zod-error-map" // Русская локализация ошибок Zod

import { StrictMode } from "react"
import { createRoot } from "react-dom/client"

import App from "./App.tsx"

// Запустить моки только в dev режиме
async function enableMocking() {
  // Проверяем, что мы в dev режиме И что переменная окружения включена
  if (import.meta.env.DEV && import.meta.env.VITE_ENABLE_MOCKS === "true") {
    const { startMockServer } = await import("./mocks/setup")
    await startMockServer()
    console.log("🔶 MSW Mock API запущен")
  }
}

enableMocking()
  .catch((error) => {
    console.warn("⚠️ MSW mock server не запустился. Продолжаем без моков.", error)
  })
  .finally(() => {
    createRoot(document.getElementById("root")!).render(
      <StrictMode>
        <App />
      </StrictMode>
    )
  })
