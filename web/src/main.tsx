import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import "./index.css"
import App from "./App.tsx"
import { startMockServer } from "./mocks/setup"

// Запустить моки в dev режиме
async function enableMocking() {
  if (import.meta.env.VITE_ENABLE_MOCKS === 'true') {
    await startMockServer()
    console.log('🔶 MSW Mock API запущен')
  }
}

enableMocking()
  .catch((error) => {
    console.warn('⚠️ MSW mock server не запустился. Продолжаем без моков.', error)
  })
  .finally(() => {
    createRoot(document.getElementById('root')!).render(
      <StrictMode>
        <App />
      </StrictMode>
    )
  })
