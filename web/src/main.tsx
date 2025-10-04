import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import "./index.css"
import App from "./App.tsx"
import { startMockServer } from "./mocks/setup"

function setupThemeSyncWithSystem() {
  if (typeof window === "undefined") {
    return () => {}
  }

  const root = document.documentElement

  const apply = (isDark: boolean) => {
    root.classList.toggle("dark", isDark)
  }

  const mql = window.matchMedia("(prefers-color-scheme: dark)")
  apply(mql.matches)

  const handleChange = (event: MediaQueryListEvent) => {
    apply(event.matches)
  }

  mql.addEventListener("change", handleChange)

  return () => {
    mql.removeEventListener("change", handleChange)
  }
}

// Запустить моки в dev режиме
async function enableMocking() {
  if (import.meta.env.VITE_ENABLE_MOCKS === 'true') {
    await startMockServer()
    console.log('🔶 MSW Mock API запущен')
  }
}

const cleanupTheme = setupThemeSyncWithSystem()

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

if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    cleanupTheme()
  })
}
