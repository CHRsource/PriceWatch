import * as React from "react"
import {
  IconCircleCheckFilled,
  IconDotsVertical,
  IconPlayerPlay,
  IconPlayerPause,
  IconTrash,
  IconExternalLink,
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
import { toast } from "sonner"

import { type WatchItem } from "@/lib/schemas/watch-item"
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

const columns: ColumnDef<WatchItem>[] = [
  {
    accessorKey: "productName",
    header: "Товар",
    cell: ({ row }) => {
      const domain = row.original.domain
      const domainBadgeColor = domain === "ozon.ru" ? "bg-blue-500/10 text-blue-500" : "bg-purple-500/10 text-purple-500"
      
      return (
        <div className="flex flex-col gap-1">
          <div className="font-medium">{row.original.productName}</div>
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
      const current = row.original.currentPrice
      const previous = row.original.previousPrice
      const priceChange = previous - current
      const priceChangePercent = previous > 0 ? ((priceChange / previous) * 100).toFixed(1) : '0'
      
      return (
        <div className="flex flex-col gap-1">
          <div className="font-semibold tabular-nums">
            {current.toLocaleString('ru-RU')} {row.original.currency}
          </div>
          {priceChange !== 0 && (
            <div className={`text-xs ${priceChange > 0 ? 'text-green-500' : 'text-red-500'}`}>
              {priceChange > 0 ? '↓' : '↑'} {Math.abs(priceChange).toLocaleString('ru-RU')} ({priceChangePercent}%)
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
            <IconCircleCheckFilled className="size-3.5" />
            В наличии
          </>
        ) : (
          <>Нет в наличии</>
        )}
      </Badge>
    ),
  },
  {
    accessorKey: "thresholdMode",
    header: "Условие",
    cell: ({ row }) => {
      const mode = row.original.thresholdMode
      let label = ''
      
      if (mode === 'below' && row.original.thresholdValue) {
        label = `< ${row.original.thresholdValue.toLocaleString('ru-RU')} ₽`
      } else if (mode === 'change_pct' && row.original.thresholdPercent) {
        label = `Изменение ≥ ${row.original.thresholdPercent}%`
      } else if (mode === 'in_stock') {
        label = 'Появление в наличии'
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
      return (
        <Badge variant="outline" className={status === 'active' ? "text-green-500" : "text-gray-500"}>
          {status === 'active' ? (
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
    accessorKey: "lastCheckedAt",
    header: "Последняя проверка",
    cell: ({ row }) => {
      const date = new Date(row.original.lastCheckedAt)
      const now = new Date()
      const diffMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60))
      
      let timeAgo = ''
      if (diffMinutes < 60) {
        timeAgo = `${diffMinutes} мин назад`
      } else if (diffMinutes < 1440) {
        timeAgo = `${Math.floor(diffMinutes / 60)} ч назад`
      } else {
        timeAgo = `${Math.floor(diffMinutes / 1440)} дн назад`
      }
      
      return (
        <div className="text-sm text-muted-foreground">
          {timeAgo}
        </div>
      )
    },
  },
  {
    accessorKey: "notificationCount",
    header: "Уведомления",
    cell: ({ row }) => (
      <div className="text-center tabular-nums">
        {row.original.notificationCount}
      </div>
    ),
  },
  {
    id: "actions",
    cell: ({ row }) => (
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
          <DropdownMenuItem onClick={() => {
            toast.promise(
              new Promise((resolve) => setTimeout(resolve, 1000)),
              {
                loading: 'Запуск проверки...',
                success: 'Проверка запущена',
                error: 'Ошибка',
              }
            )
          }}>
            <IconPlayerPlay className="size-4" />
            Проверить сейчас
          </DropdownMenuItem>
          <DropdownMenuItem>
            {row.original.status === 'active' ? (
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
          <DropdownMenuItem>
            Редактировать
          </DropdownMenuItem>
          <DropdownMenuItem>
            Открыть детали
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive">
            <IconTrash className="size-4" />
            Удалить
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    ),
  },
]

export function WatchItemsTable({
  data: initialData,
}: {
  data: WatchItem[]
}) {
  const [data] = React.useState(() => initialData)
  const [columnVisibility, setColumnVisibility] =
    React.useState<VisibilityState>({})
  const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>(
    []
  )
  const [sorting, setSorting] = React.useState<SortingState>([])
  const [pagination, setPagination] = React.useState({
    pageIndex: 0,
    pageSize: 10,
  })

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
                        : flexRender(
                            header.column.columnDef.header,
                            header.getContext()
                          )}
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
                <TableCell
                  colSpan={columns.length}
                  className="h-24 text-center"
                >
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
            Страница {table.getState().pagination.pageIndex + 1} из{" "}
            {table.getPageCount()}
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
    </div>
  )
}
