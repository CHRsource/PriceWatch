import { IconCircleCheckFilled, IconLoader } from "@tabler/icons-react"
import { type ColumnDef } from "@tanstack/react-table"

import { Badge } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"
import { type WatchItemDisplay } from "@/lib/schemas/watch-item"

import { TableCellViewer } from "../cell-viewer"
import { DragHandle } from "./drag-handle"

export const columns: ColumnDef<WatchItemDisplay>[] = [
  {
    id: "drag",
    header: () => null,
    cell: ({ row }) => <DragHandle id={row.original.id} />,
  },
  {
    id: "select",
    header: ({ table }) => (
      <div className="flex items-center justify-center">
        <Checkbox
          checked={
            table.getIsAllPageRowsSelected() ||
            (table.getIsSomePageRowsSelected() && "indeterminate")
          }
          onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
          aria-label="Select all"
        />
      </div>
    ),
    cell: ({ row }) => (
      <div className="flex items-center justify-center">
        <Checkbox
          checked={row.getIsSelected()}
          onCheckedChange={(value) => row.toggleSelected(!!value)}
          aria-label="Select row"
        />
      </div>
    ),
    enableSorting: false,
    enableHiding: false,
  },
  {
    accessorKey: "productName",
    header: "Товар",
    cell: ({ row }) => {
      return <TableCellViewer item={row.original} />
    },
    enableHiding: false,
  },
  {
    accessorKey: "domain",
    header: "Магазин",
    cell: ({ row }) => (
      <Badge variant="outline" className="text-muted-foreground px-1.5">
        {row.original.domain}
      </Badge>
    ),
  },
  {
    accessorKey: "type",
    header: "Тип",
    cell: ({ row }) => (
      <Badge variant="outline" className="text-muted-foreground px-1.5">
        {row.original.type === "price" ? "Цена" : "Наличие"}
      </Badge>
    ),
  },
  {
    accessorKey: "status",
    header: "Статус",
    cell: ({ row }) => (
      <Badge variant="outline" className="text-muted-foreground px-1.5">
        {row.original.status === "active" ? (
          <IconCircleCheckFilled className="mr-1 h-3 w-3 fill-green-500 dark:fill-green-400" />
        ) : (
          <IconLoader className="mr-1 h-3 w-3" />
        )}
        {row.original.status === "active" ? "Активно" : "Пауза"}
      </Badge>
    ),
  },
  {
    accessorKey: "currentPrice",
    header: () => <div className="w-full text-right">Текущая цена</div>,
    cell: ({ row }) => {
      const price = row.original.currentPrice
      const currency = row.original.currency || "RUB"

      if (!price) return <div className="text-right text-muted-foreground">—</div>

      return (
        <div className="text-right font-medium">
          {new Intl.NumberFormat("ru-RU", {
            style: "currency",
            currency: currency,
          }).format(price)}
        </div>
      )
    },
  },
  {
    accessorKey: "threshold",
    header: "Порог",
    cell: ({ row }) => {
      const threshold = row.original.threshold

      if (!threshold) return <div className="text-muted-foreground">—</div>

      if (threshold.mode === "below") {
        return (
          <div>
            &lt; {threshold.value} {threshold.currency}
          </div>
        )
      }

      if (threshold.mode === "change_pct") {
        return <div>Изменение {threshold.percent}%</div>
      }

      if (threshold.mode === "in_stock") {
        return <div>Появление в наличии</div>
      }

      return <div className="text-muted-foreground">—</div>
    },
  },
  {
    accessorKey: "last_checked_at",
    header: "Последняя проверка",
    cell: ({ row }) => {
      const date = row.original.last_checked_at

      if (!date) {
        return <div className="text-sm text-muted-foreground">Еще не проверялось</div>
      }

      const formatted = new Date(date).toLocaleString("ru-RU", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })

      return <div className="text-sm">{formatted}</div>
    },
  },
]
