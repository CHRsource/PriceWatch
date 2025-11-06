import {
  IconCircleCheckFilled,
  IconDotsVertical,
  IconExternalLink,
  IconLoader2,
  IconPencil,
  IconPlayerPause,
  IconPlayerPlay,
  IconTrash,
} from "@tabler/icons-react"
import {
  type ColumnDef,
  type ColumnFiltersState,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  type SortingState,
  useReactTable,
  type VisibilityState,
} from "@tanstack/react-table"
import * as React from "react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { type WatchItemDisplay } from "@/lib/schemas/watch-item"

import { useRunCheck, useUpdateWatchItem } from "../hooks/use-watch-items"
import { DeleteItemDialog } from "./delete-item-dialog"
import { EditItemDialog } from "./edit-item-dialog"
import { WatchItemDetailsDialog } from "./watch-item-details-dialog"

const columns: ColumnDef<WatchItemDisplay>[] = [
  {
    accessorKey: "productName",
    header: () => <div className="pl-2">Товар</div>,
    cell: ({ row }) => {
      const domain = row.original.domain
      const domainBadgeColor =
        domain === "ozon.ru" ? "bg-blue-500/10 text-blue-500" : "bg-purple-500/10 text-purple-500"

      return (
        <div className="flex flex-col gap-1 pl-2">
          <div className="font-medium max-w-xs truncate" title={row.original.productName}>
            {row.original.productName}
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className={`px-1.5 ${domainBadgeColor}`}>
              {domain}
            </Badge>
            <a
              href={row.original.url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-muted-foreground hover:text-foreground transition-colors"
            >
              <IconExternalLink className="size-3.5" />
            </a>
          </div>
        </div>
      )
    },
    enableHiding: false,
  },
  {
    accessorKey: "currentPrice",
    header: "Цена",
    cell: ({ row }) => {
      const current = row.original.currentPrice ?? 0
      const previous = row.original.previousPrice ?? current
      const priceChange = previous - current
      const priceChangePercent = previous > 0 ? ((priceChange / previous) * 100).toFixed(1) : "0"

      return (
        <div className="flex flex-col gap-1">
          <div className="font-semibold tabular-nums">
            {current.toLocaleString("ru-RU")} {row.original.currency ?? "₽"}
          </div>
          {priceChange !== 0 && (
            <div className={`text-xs ${priceChange > 0 ? "text-green-500" : "text-red-500"}`}>
              {priceChange > 0 ? "↓" : "↑"} {Math.abs(priceChange).toLocaleString("ru-RU")} (
              {priceChangePercent}%)
            </div>
          )}
        </div>
      )
    },
  },
  {
    accessorKey: "inStock",
    header: "Наличие",
    cell: ({ row }) => (
      <Badge variant="outline" className={row.original.inStock ? "text-green-500" : "text-red-500"}>
        {row.original.inStock ? (
          <>
            <IconCircleCheckFilled className="size-3.5" />В наличии
          </>
        ) : (
          <>Нет в наличии</>
        )}
      </Badge>
    ),
  },
  {
    id: "threshold",
    header: "Условие",
    cell: ({ row }) => {
      const item = row.original
      let label = ""

      if (item.threshold_mode === "below" && item.threshold_value) {
        label = `< ${item.threshold_value.toLocaleString("ru-RU")} ${item.threshold_currency || "₽"}`
      } else if (item.threshold_mode === "change_pct" && item.threshold_percent) {
        label = `Изменение ≥ ${item.threshold_percent}%`
      } else if (item.threshold_mode === "in_stock") {
        label = "Появление в наличии"
      } else {
        label = "—"
      }

      return (
        <Badge variant="outline" className="text-muted-foreground px-1.5">
          {label}
        </Badge>
      )
    },
  },
  {
    accessorKey: "status",
    header: "Статус",
    cell: ({ row }) => {
      const status = row.original.status

      if (status === "pending" || status === "running") {
        return (
          <Badge variant="outline" className="text-blue-500">
            <IconLoader2 className="size-3.5 animate-spin" />
            {status === "pending" ? "Ожидание..." : "Выполняется..."}
          </Badge>
        )
      }

      return (
        <Badge
          variant="outline"
          className={status === "active" ? "text-green-500" : "text-gray-500"}
        >
          {status === "active" ? (
            <>
              <IconPlayerPlay className="size-3.5" />
              Активно
            </>
          ) : (
            <>
              <IconPlayerPause className="size-3.5" />
              Приостановлено
            </>
          )}
        </Badge>
      )
    },
  },
  {
    accessorKey: "last_checked_at",
    header: "Последняя проверка",
    cell: ({ row }) => {
      if (!row.original.last_checked_at) {
        return <div className="text-sm text-muted-foreground">Никогда</div>
      }

      const date = new Date(row.original.last_checked_at)
      const now = new Date()
      const diffMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60))

      let timeAgo = ""
      if (diffMinutes < 60) {
        timeAgo = `${diffMinutes} мин назад`
      } else if (diffMinutes < 1440) {
        timeAgo = `${Math.floor(diffMinutes / 60)} ч назад`
      } else {
        timeAgo = `${Math.floor(diffMinutes / 1440)} дн назад`
      }

      return <div className="text-sm text-muted-foreground">{timeAgo}</div>
    },
  },
  {
    accessorKey: "notificationCount",
    header: "Уведомления",
    cell: ({ row }) => (
      <div className="text-center tabular-nums">{row.original.notificationCount}</div>
    ),
  },
  {
    id: "actions",
    cell: ({ row, table }) => {
      // Получаем хуки из мета данных таблицы
      const meta = table.options.meta as
        | {
            runCheck?: (id: string) => void
            updateItem?: (params: { id: string; payload: { status: string } }) => void
          }
        | undefined
      const runCheck = meta?.runCheck
      const updateItem = meta?.updateItem

      return (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              className="data-[state=open]:bg-muted text-muted-foreground flex size-8"
              size="icon"
            >
              <IconDotsVertical />
              <span className="sr-only">Открыть меню</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            <DropdownMenuItem
              onClick={() => {
                if (runCheck) {
                  runCheck(row.original.id)
                }
              }}
              disabled={row.original.status === "pending" || row.original.status === "running"}
            >
              {row.original.status === "pending" || row.original.status === "running" ? (
                <IconLoader2 className="size-4 animate-spin" />
              ) : (
                <IconPlayerPlay className="size-4" />
              )}
              Проверить сейчас
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => {
                if (updateItem) {
                  const newStatus = row.original.status === "active" ? "paused" : "active"
                  updateItem({ id: row.original.id, payload: { status: newStatus } })
                }
              }}
            >
              {row.original.status === "active" ? (
                <>
                  <IconPlayerPause className="size-4" />
                  Приостановить
                </>
              ) : (
                <>
                  <IconPlayerPlay className="size-4" />
                  Возобновить
                </>
              )}
            </DropdownMenuItem>
            <EditItemDialog
              itemId={row.original.id}
              defaultValues={{
                url: row.original.url,
                type: row.original.threshold_mode === "in_stock" ? "availability" : "price",
                thresholdMode: row.original.threshold_mode,
                thresholdValue: row.original.threshold_value,
                thresholdPercent: row.original.threshold_percent,
                checkIntervalMin: row.original.check_interval_min,
                saveSnapshots: true,
              }}
              trigger={
                <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
                  <IconPencil className="size-4" />
                  Редактировать
                </DropdownMenuItem>
              }
            />
            <DropdownMenuSeparator />
            <DeleteItemDialog
              itemId={row.original.id}
              itemName={row.original.productName}
              trigger={
                <DropdownMenuItem
                  variant="destructive"
                  onSelect={(e) => e.preventDefault()}
                  className="text-destructive"
                >
                  <IconTrash className="size-4" />
                  Удалить
                </DropdownMenuItem>
              }
            />
          </DropdownMenuContent>
        </DropdownMenu>
      )
    },
  },
]

export function WatchItemsTable({ data }: { data: WatchItemDisplay[] }) {
  const [columnVisibility, setColumnVisibility] = React.useState<VisibilityState>({})
  const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>([])
  const [sorting, setSorting] = React.useState<SortingState>([])
  const [pagination, setPagination] = React.useState({
    pageIndex: 0,
    pageSize: 10,
  })

  // Состояние для диалога деталей наблюдения
  const [selectedItemId, setSelectedItemId] = React.useState<string | null>(null)
  const [detailsDialogOpen, setDetailsDialogOpen] = React.useState(false)

  // Хуки для операций
  const runCheckMutation = useRunCheck()
  const updateMutation = useUpdateWatchItem()

  // Обработчик клика на строку таблицы
  const handleRowClick = (itemId: string, event: React.MouseEvent) => {
    // Игнорируем клик, если он был на кнопке или в dropdown меню
    const target = event.target as HTMLElement
    if (
      target.closest("button") ||
      target.closest('[role="menuitem"]') ||
      target.closest("a")
    ) {
      return
    }

    setSelectedItemId(itemId)
    setDetailsDialogOpen(true)
  }

  const table = useReactTable({
    data,
    columns,
    state: {
      sorting,
      columnVisibility,
      columnFilters,
      pagination,
    },
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    onColumnVisibilityChange: setColumnVisibility,
    onPaginationChange: setPagination,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    // Передаем мутации в meta для использования в колонках
    meta: {
      runCheck: (id: string) => runCheckMutation.mutate(id),
      updateItem: updateMutation.mutate,
    },
  })

  return (
    <div className="flex flex-col gap-4 px-4 lg:px-6">
      <div className="overflow-hidden rounded-lg border">
        <Table>
          <TableHeader className="bg-muted sticky top-0 z-10">
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map((header) => {
                  return (
                    <TableHead key={header.id} colSpan={header.colSpan}>
                      {header.isPlaceholder
                        ? null
                        : flexRender(header.column.columnDef.header, header.getContext())}
                    </TableHead>
                  )
                })}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows?.length ? (
              table.getRowModel().rows.map((row) => (
                <TableRow
                  key={row.id}
                  data-state={row.getIsSelected() && "selected"}
                  onClick={(e) => handleRowClick(row.original.id, e)}
                  className="cursor-pointer"
                >
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id}>
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={columns.length} className="h-24 text-center">
                  Нет данных
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <div className="flex items-center justify-between px-4">
        <div className="text-muted-foreground text-sm">
          Показано {table.getRowModel().rows.length} из {data.length} наблюдений
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => table.previousPage()}
            disabled={!table.getCanPreviousPage()}
          >
            Назад
          </Button>
          <div className="text-sm">
            Страница {table.getState().pagination.pageIndex + 1} из {table.getPageCount()}
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => table.nextPage()}
            disabled={!table.getCanNextPage()}
          >
            Вперед
          </Button>
        </div>
      </div>

      {/* Диалог деталей наблюдения */}
      <WatchItemDetailsDialog
        itemId={selectedItemId}
        open={detailsDialogOpen}
        onOpenChange={setDetailsDialogOpen}
      />
    </div>
  )
}
