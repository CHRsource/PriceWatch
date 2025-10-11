import { IconPlus } from "@tabler/icons-react"

import { EmptyState } from "@/components/feedback/empty-state"
import { ErrorState } from "@/components/feedback/error-state"
import { TableSkeleton } from "@/components/feedback/table-skeleton"
import { SectionCards } from "@/components/section-cards"
import { CreateItemDialog, useWatchItems, WatchItemsTable } from "@/features/watch-items"

export default function Dashboard() {
  // Используем реальный API через TanStack Query
  const { data, isLoading, isError, error, refetch } = useWatchItems()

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
