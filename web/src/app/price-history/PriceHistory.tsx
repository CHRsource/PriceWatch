import { ErrorState, TableSkeleton } from "@/components/feedback"
import { useJobEvents, useWatchItems, WatchItemsCards } from "@/features/watch-items"
import { usePageTitle } from "@/hooks/use-page-title"

export default function PriceHistory() {
  usePageTitle("История цен")

  const { data, isLoading, isError, error, refetch } = useWatchItems()

  // Подключаемся к SSE для автоматического обновления статусов
  useJobEvents()

  return (
    <>
      {/* Заголовок */}
      <div className="flex items-center justify-between px-4 lg:px-6">
        <div>
          <h1 className="text-2xl font-bold">История цен</h1>
          <p className="text-sm text-muted-foreground">
            Графики динамики цен по отслеживаемым товарам
          </p>
        </div>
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
          title="Не удалось загрузить данные"
          description={
            error instanceof Error ? error.message : "Произошла ошибка при загрузке данных"
          }
          onRetry={() => refetch()}
        />
      )}

      {/* Карточки с графиками */}
      {!isLoading && !isError && data?.items && data.items.length > 0 && (
        <WatchItemsCards data={data.items} />
      )}
    </>
  )
}
