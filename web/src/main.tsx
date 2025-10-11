import "./index.css"
import "@/lib/zod-error-map" // Русская локализация ошибок Zod

import { StrictMode } from "react"
import { createRoot } from "react-dom/client"

import { config } from "@/lib/config"

import App from "./App.tsx"
import { startMockServer } from "./mocks/setup"

// Запустить моки в dev режиме
async function enableMocking() {
  if (config.VITE_ENABLE_MOCKS) {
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
