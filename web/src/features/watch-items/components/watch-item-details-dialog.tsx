import {
  IconCircleCheckFilled,
  IconExternalLink,
  IconLoader2,
  IconPlayerPause,
  IconPlayerPlay,
  IconX,
} from "@tabler/icons-react"

import { Badge } from "@/components/ui/badge"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Separator } from "@/components/ui/separator"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

import { useJobEvents } from "../hooks/use-job-events"
import { useWatchItem, useWatchItemHistory } from "../hooks/use-watch-items"

interface WatchItemDetailsDialogProps {
  itemId: string | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function WatchItemDetailsDialog({
  itemId,
  open,
  onOpenChange,
}: WatchItemDetailsDialogProps) {
  // Загружаем данные о товаре
  const {
    data: item,
    isLoading: isLoadingItem,
    isError: isErrorItem,
  } = useWatchItem(itemId || "")

  // Загружаем историю проверок (последние 50 записей)
  const {
    data: history,
    isLoading: isLoadingHistory,
    isError: isErrorHistory,
  } = useWatchItemHistory(itemId || "", { limit: 50 })

  // Подключаемся к SSE для реал-тайм обновлений
  useJobEvents(itemId || undefined)

  if (!itemId) return null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-[700px]">
        {isLoadingItem ? (
          <div className="flex items-center justify-center py-12">
            <IconLoader2 className="size-8 animate-spin text-muted-foreground" />
          </div>
        ) : isErrorItem ? (
          <div className="flex flex-col items-center justify-center gap-2 py-12">
            <IconX className="size-12 text-destructive" />
            <p className="text-muted-foreground">Не удалось загрузить данные о наблюдении</p>
          </div>
        ) : item ? (
          <>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 pr-6">
                <span className="line-clamp-2">{item.productName || "Наблюдение"}</span>
              </DialogTitle>
              <DialogDescription className="flex items-center gap-2">
                <Badge
                  variant="outline"
                  className={
                    item.domain === "ozon.ru"
                      ? "bg-blue-500/10 text-blue-500"
                      : "bg-purple-500/10 text-purple-500"
                  }
                >
                  {item.domain}
                </Badge>
                <a
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-muted-foreground hover:text-foreground transition-colors"
                >
                  <IconExternalLink className="size-4" />
                </a>
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-6">
              {/* Основная информация */}
              <div>
                <h3 className="mb-3 text-sm font-semibold">Основная информация</h3>
                <div className="grid grid-cols-2 gap-4">
                  {/* Статус */}
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">Статус</p>
                    <Badge
                      variant="outline"
                      className={
                        item.status === "pending" || item.status === "running"
                          ? "text-blue-500"
                          : item.status === "active"
                            ? "text-green-500"
                            : "text-gray-500"
                      }
                    >
                      {item.status === "pending" || item.status === "running" ? (
                        <>
                          <IconLoader2 className="size-3.5 animate-spin" />
                          {item.status === "pending" ? "Ожидание..." : "Выполняется..."}
                        </>
                      ) : item.status === "active" ? (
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
                  </div>

                  {/* Наличие */}
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">Наличие</p>
                    <Badge
                      variant="outline"
                      className={item.inStock ? "text-green-500" : "text-red-500"}
                    >
                      {item.inStock ? (
                        <>
                          <IconCircleCheckFilled className="size-3.5" />В наличии
                        </>
                      ) : (
                        <>Нет в наличии</>
                      )}
                    </Badge>
                  </div>

                  {/* Текущая цена */}
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">Текущая цена</p>
                    <p className="text-lg font-semibold tabular-nums">
                      {item.currentPrice?.toLocaleString("ru-RU") || "—"} {item.currency || "₽"}
                    </p>
                    {item.previousPrice !== undefined &&
                      item.currentPrice !== undefined &&
                      item.previousPrice !== item.currentPrice && (
                        <p
                          className={`text-xs ${
                            item.previousPrice > item.currentPrice
                              ? "text-green-500"
                              : "text-red-500"
                          }`}
                        >
                          {item.previousPrice > item.currentPrice ? "↓" : "↑"}{" "}
                          {Math.abs(item.previousPrice - item.currentPrice).toLocaleString(
                            "ru-RU"
                          )}{" "}
                          (
                          {(
                            (Math.abs(item.previousPrice - item.currentPrice) /
                              item.previousPrice) *
                            100
                          ).toFixed(1)}
                          %)
                        </p>
                      )}
                  </div>

                  {/* Условие триггера */}
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">Условие уведомления</p>
                    <Badge variant="outline" className="text-muted-foreground">
                      {item.threshold_mode === "below" && item.threshold_value
                        ? `< ${item.threshold_value.toLocaleString("ru-RU")} ${item.threshold_currency || "₽"}`
                        : item.threshold_mode === "change_pct" && item.threshold_percent
                          ? `Изменение ≥ ${item.threshold_percent}%`
                          : item.threshold_mode === "in_stock"
                            ? "Появление в наличии"
                            : "—"}
                    </Badge>
                  </div>

                  {/* Интервал проверки */}
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">Интервал проверки</p>
                    <p className="text-sm">
                      {item.check_interval_min < 60
                        ? `${item.check_interval_min} мин`
                        : `${(item.check_interval_min / 60).toFixed(1)} ч`}
                    </p>
                  </div>

                  {/* Последняя проверка */}
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">Последняя проверка</p>
                    <p className="text-sm">
                      {item.last_checked_at
                        ? new Date(item.last_checked_at).toLocaleString("ru-RU", {
                            day: "2-digit",
                            month: "2-digit",
                            year: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })
                        : "Никогда"}
                    </p>
                  </div>
                </div>
              </div>

              <Separator />

              {/* Таблица истории проверок */}
              <div>
                <h3 className="mb-3 text-sm font-semibold">История проверок</h3>

                {isLoadingHistory ? (
                  <div className="flex items-center justify-center py-8">
                    <IconLoader2 className="size-6 animate-spin text-muted-foreground" />
                  </div>
                ) : isErrorHistory ? (
                  <p className="text-sm text-destructive">
                    Не удалось загрузить историю проверок
                  </p>
                ) : !history?.items || history.items.length === 0 ? (
                  <p className="text-sm text-muted-foreground">История проверок пока пуста</p>
                ) : (
                  <div className="overflow-hidden rounded-lg border">
                    <Table>
                      <TableHeader className="bg-muted sticky top-0 z-10">
                        <TableRow>
                          <TableHead>Время проверки</TableHead>
                          <TableHead className="text-right">Цена</TableHead>
                          <TableHead className="text-right">Изменение</TableHead>
                          <TableHead className="text-center">Наличие</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {history.items
                          .slice()
                          .reverse()
                          .map((item, index, reversedArray) => {
                            // Вычисляем изменение относительно предыдущей записи
                            const prevItem = reversedArray[index + 1]
                            const priceChange =
                              prevItem && item.price && prevItem.price
                                ? item.price - prevItem.price
                                : undefined
                            const priceChangePercent =
                              prevItem && prevItem.price && priceChange
                                ? ((priceChange / prevItem.price) * 100).toFixed(1)
                                : undefined

                            return (
                              <TableRow key={item.id}>
                                <TableCell className="text-sm">
                                  {new Date(item.checked_at).toLocaleString("ru-RU", {
                                    day: "2-digit",
                                    month: "2-digit",
                                    year: "numeric",
                                    hour: "2-digit",
                                    minute: "2-digit",
                                  })}
                                </TableCell>
                                <TableCell className="text-right font-medium tabular-nums">
                                  {item.price !== undefined && item.price !== null ? (
                                    <>
                                      {item.price.toLocaleString("ru-RU")} {item.currency || "₽"}
                                    </>
                                  ) : (
                                    <span className="text-muted-foreground">—</span>
                                  )}
                                </TableCell>
                                <TableCell className="text-right text-sm">
                                  {priceChange !== undefined && priceChange !== 0 ? (
                                    <span
                                      className={
                                        priceChange < 0 ? "text-green-500" : "text-red-500"
                                      }
                                    >
                                      {priceChange < 0 ? "↓" : "↑"}{" "}
                                      {Math.abs(priceChange).toLocaleString("ru-RU")}
                                      {priceChangePercent && ` (${priceChangePercent}%)`}
                                    </span>
                                  ) : (
                                    <span className="text-muted-foreground">—</span>
                                  )}
                                </TableCell>
                                <TableCell className="text-center">
                                  <Badge
                                    variant="outline"
                                    className={item.in_stock ? "text-green-500" : "text-red-500"}
                                  >
                                    {item.in_stock ? (
                                      <>
                                        <IconCircleCheckFilled className="size-3" />
                                        Да
                                      </>
                                    ) : (
                                      <>Нет</>
                                    )}
                                  </Badge>
                                </TableCell>
                              </TableRow>
                            )
                          })}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </div>
            </div>
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  )
}
