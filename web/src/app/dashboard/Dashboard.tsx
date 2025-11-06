import { IconPlus } from "@tabler/icons-react"
import { useEffect } from "react"

import { EmptyState } from "@/components/feedback/empty-state"
import { ErrorState } from "@/components/feedback/error-state"
import { TableSkeleton } from "@/components/feedback/table-skeleton"
import { SectionCards } from "@/components/section-cards"
import {
  CreateItemDialog,
  useJobEvents,
  useWatchItems,
  WatchItemsTable,
} from "@/features/watch-items"
import { usePageTitle } from "@/hooks/use-page-title"
import { healthAPI } from "@/lib/api"

export default function Dashboard() {
  usePageTitle("Мои наблюдения")

  // Используем реальный API через TanStack Query
  const { data, isLoading, isError, error, refetch } = useWatchItems()

  // Подключаемся к SSE для автоматического обновления статусов
  useJobEvents()

  // Health check в DEV режиме
  useEffect(() => {
    if (import.meta.env.DEV) {
      const checkHealth = async () => {
        try {
          const [health, readiness] = await Promise.all([
            healthAPI.checkHealth(),
            healthAPI.checkReadiness(),
          ])

          console.group("🏥 System Health Check")
          console.log("Health:", health)
          console.log("Readiness:", readiness)
          console.log(
            "Status:",
            readiness.status === "ok" ? "✅ All systems operational" : "⚠️ System degraded"
          )
          console.groupEnd()
        } catch (error) {
          console.error("❌ Health check failed:", error)
        }
      }

      checkHealth()
    }
  }, [])

  return (
    <>
      {/* Заголовок с кнопкой добавления */}
      <div className="flex items-center justify-between px-4 lg:px-6">
        <div>
          <h1 className="text-2xl font-bold">Мои наблюдения</h1>
          <p className="text-sm text-muted-foreground">Отслеживайте цены и наличие товаров</p>
        </div>
        <CreateItemDialog />
      </div>

      {/* Состояние загрузки */}
      {isLoading && (
        <div className="px-4 lg:px-6">
          <TableSkeleton />
        </div>
      )}

      {/* Состояние ошибки */}
      {isError && (
        <ErrorState
          title="Не удалось загрузить наблюдения"
          description={
            error instanceof Error ? error.message : "Произошла ошибка при загрузке данных"
          }
          onRetry={() => refetch()}
        />
      )}

      {/* Пустое состояние */}
      {!isLoading && !isError && data?.items.length === 0 && (
        <EmptyState
          title="Нет наблюдений"
          description="Добавьте первое наблюдение за товаром, чтобы начать отслеживание цены"
          icon={<IconPlus className="size-12" />}
          action={<CreateItemDialog />}
        />
      )}

      {/* Данные */}
      {!isLoading && !isError && data && data.items.length > 0 && (
        <>
          <SectionCards data={data.items} />
          <WatchItemsTable data={data.items} />
        </>
      )}
    </>
  )
}
