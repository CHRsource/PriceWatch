import { IconPlus } from "@tabler/icons-react"

import { EmptyState } from "@/components/feedback/empty-state"
import { ErrorState } from "@/components/feedback/error-state"
import { TableSkeleton } from "@/components/feedback/table-skeleton"
import { AppSidebar } from "@/components/layout/app-sidebar"
import { SiteHeader } from "@/components/layout/site-header"
import { SectionCards } from "@/components/section-cards"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import {
  CreateItemDialog,
  useWatchItems,
  WatchItemsCards,
  WatchItemsTable,
} from "@/features/watch-items"

export default function Dashboard() {
  // Используем реальный API через TanStack Query
  const { data, isLoading, isError, error, refetch } = useWatchItems()

  return (
    <SidebarProvider
      style={
        {
          "--sidebar-width": "calc(var(--spacing) * 72)",
          "--header-height": "calc(var(--spacing) * 12)",
        } as React.CSSProperties
      }
    >
      <AppSidebar variant="inset" />
      <SidebarInset>
        <SiteHeader />
        <div className="flex flex-1 flex-col">
          <div className="@container/main flex flex-1 flex-col gap-2">
            <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6">
              {/* Заголовок с кнопкой добавления */}
              <div className="flex items-center justify-between px-4 lg:px-6">
                <div>
                  <h1 className="text-2xl font-bold">Мои наблюдения</h1>
                  <p className="text-sm text-muted-foreground">
                    Отслеживайте цены и наличие товаров
                  </p>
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
                  <WatchItemsCards data={data.items} />
                </>
              )}
            </div>
          </div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}
