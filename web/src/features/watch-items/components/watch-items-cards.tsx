"use client"

import {
  IconAlertCircle,
  IconCircleCheckFilled,
  IconClock,
  IconDotsVertical,
  IconLoader2,
  IconPencil,
  IconPlayerPause,
  IconPlayerPlay,
  IconReload,
  IconTrash,
} from "@tabler/icons-react"
import { useState } from "react"

import { MiniPriceChart } from "@/components/charts/mini-price-chart"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { type WatchItemDisplay } from "@/lib/schemas/watch-item"

import { useRunCheck, useUpdateWatchItem, useWatchItemsHistory } from "../hooks/use-watch-items"
import { DeleteItemDialog } from "./delete-item-dialog"
import { EditItemDialog } from "./edit-item-dialog"
import { WatchItemDetailsDialog } from "./watch-item-details-dialog"

interface WatchItemsCardsProps {
  data: WatchItemDisplay[]
}

// Преобразуем данные истории цен из API в формат для графика
const transformHistoryToChartData = (
  historyItems?: Array<{ checked_at: string; price?: number }>
) => {
  if (!historyItems || historyItems.length === 0) {
    return []
  }

  return historyItems
    .filter((item) => item.price !== undefined && item.price !== null)
    .map((item) => ({
      date: item.checked_at,
      price: item.price!,
    }))
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
}

export function WatchItemsCards({ data }: WatchItemsCardsProps) {
  // Состояние для диалога деталей
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null)
  const [isDetailsOpen, setIsDetailsOpen] = useState(false)

  // Хуки для операций
  const runCheckMutation = useRunCheck()
  const updateMutation = useUpdateWatchItem()

  // Загружаем историю цен для всех товаров (последние 20 точек)
  const itemIds = data.map((item) => item.id)
  const historyQueries = useWatchItemsHistory(itemIds, { limit: 20 })

  return (
    <TooltipProvider>
      <div className="flex flex-col gap-4 px-4 lg:px-6">
        <h2 className="text-lg font-semibold">Товары с графиками</h2>
        <div className="grid grid-cols-1 gap-3">
          {data.map((item, index) => {
            const currentPrice = item.currentPrice ?? 0
            const previousPrice = item.previousPrice ?? currentPrice

            // Получаем историю для текущего товара
            const historyQuery = historyQueries[index]
            const historyData = historyQuery?.data
            const chartData = transformHistoryToChartData(historyData?.items)

            const priceChange = previousPrice - currentPrice
            const priceChangePercent =
              previousPrice > 0 ? ((priceChange / previousPrice) * 100).toFixed(1) : "0"

            const lastCheckDate = item.last_checked_at ? new Date(item.last_checked_at) : new Date()
            const timeAgo = lastCheckDate.toLocaleTimeString("ru-RU", {
              hour: "2-digit",
              minute: "2-digit",
            })

            return (
              <Card
                key={item.id}
                className="overflow-hidden transition-colors hover:bg-muted/50 py-1 cursor-pointer"
                onClick={() => {
                  setSelectedItemId(item.id)
                  setIsDetailsOpen(true)
                }}
              >
                <CardContent className="p-4 pt-3">
                  <div className="flex flex-col gap-3">
                    {/* Первый ряд: Заголовок и кнопки */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-3 flex-1 min-w-0">
                        <h3 className="font-medium text-l line-clamp-1">
                          {item.productName || "Товар"}
                        </h3>
                        <Badge
                          variant="outline"
                          className={
                            item.domain === "ozon.ru"
                              ? "bg-blue-500/10 text-blue-500"
                              : "bg-purple-500/10 text-purple-500"
                          }
                        >
                          {item.domain === "ozon.ru" ? "OZON" : "WB"}
                        </Badge>
                        {(item.status === "pending" || item.status === "running") && (
                          <Badge variant="outline" className="bg-blue-500/10 text-blue-500">
                            <IconLoader2 className="size-3 animate-spin" />
                            {item.status === "pending" ? "Ожидание..." : "Выполняется..."}
                          </Badge>
                        )}
                      </div>

                      {/* Кнопки действий */}
                      <div className="flex items-center gap-2">
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              variant="outline"
                              size="icon"
                              className="size-8"
                              onClick={(e) => {
                                e.stopPropagation()
                                const newStatus = item.status === "active" ? "paused" : "active"
                                updateMutation.mutate({
                                  id: item.id,
                                  payload: { status: newStatus },
                                })
                              }}
                            >
                              {item.status === "active" ? (
                                <IconPlayerPause className="size-4" />
                              ) : (
                                <IconPlayerPlay className="size-4" />
                              )}
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>
                            <p>{item.status === "active" ? "Приостановить" : "Возобновить"}</p>
                          </TooltipContent>
                        </Tooltip>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              variant="outline"
                              size="icon"
                              className="size-8"
                              onClick={(e) => {
                                e.stopPropagation()
                                runCheckMutation.mutate(item.id)
                              }}
                              disabled={
                                runCheckMutation.isPending ||
                                item.status === "pending" ||
                                item.status === "running"
                              }
                            >
                              {runCheckMutation.isPending ||
                              item.status === "pending" ||
                              item.status === "running" ? (
                                <IconLoader2 className="size-4 animate-spin" />
                              ) : (
                                <IconReload className="size-4" />
                              )}
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>
                            <p>Проверить сейчас</p>
                          </TooltipContent>
                        </Tooltip>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="outline"
                              size="icon"
                              className="size-8"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <IconDotsVertical className="size-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-48">
                            <EditItemDialog
                              itemId={item.id}
                              defaultValues={{
                                url: item.url,
                                type: item.threshold_mode === "in_stock" ? "availability" : "price",
                                thresholdMode: item.threshold_mode,
                                thresholdValue: item.threshold_value,
                                thresholdPercent: item.threshold_percent,
                                checkIntervalMin: item.check_interval_min,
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
                              itemId={item.id}
                              itemName={item.productName}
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
                      </div>
                    </div>

                    {/* Второй ряд: Подробности и график */}
                    <div className="flex gap-4">
                      {/* Левая часть - подробности */}
                      <div className="flex flex-col gap-2 flex-shrink-0 min-w-[160px]">
                        {/* Статус и время */}
                        <div className="flex items-center gap-4 text-xs text-muted-foreground">
                          <div className="flex items-center gap-1.5">
                            {(item.inStock ?? true) ? (
                              <>
                                <IconCircleCheckFilled className="size-3.5 text-green-500" />
                                <span>В наличии</span>
                              </>
                            ) : (
                              <>
                                <IconAlertCircle className="size-3.5 text-red-500" />
                                <span>Нет в наличии</span>
                              </>
                            )}
                          </div>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <div className="flex items-center gap-1.5 cursor-help">
                                <IconClock className="size-3.5" />
                                <span>{timeAgo}</span>
                              </div>
                            </TooltipTrigger>
                            <TooltipContent>
                              <p>Время последней проверки</p>
                            </TooltipContent>
                          </Tooltip>
                        </div>

                        {/* Цена */}
                        <div className="flex items-baseline gap-2">
                          <div className="text-2xl font-bold tabular-nums text-muted-foreground/20">
                            ₽
                          </div>
                          <div className="flex flex-col">
                            <div className="text-xl font-semibold tabular-nums">
                              {currentPrice.toLocaleString("ru-RU")} ₽
                            </div>
                            {priceChange !== 0 && (
                              <div
                                className={`text-xs font-medium ${priceChange > 0 ? "text-green-500" : "text-red-500"}`}
                              >
                                {priceChange > 0 ? "↓" : "↑"}{" "}
                                {Math.abs(priceChange).toLocaleString("ru-RU")} ₽ (
                                {priceChangePercent}%)
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Условие отслеживания */}
                        <div className="flex flex-col gap-1 pt-2">
                          <span className="text-xs text-muted-foreground">Условие:</span>
                          <div className="text-sm font-medium tabular-nums text-muted-foreground">
                            {item.threshold_mode === "below" && item.threshold_value && (
                              <>
                                &lt; {item.threshold_value.toLocaleString("ru-RU")}{" "}
                                {item.threshold_currency || "₽"}
                              </>
                            )}
                            {item.threshold_mode === "change_pct" && item.threshold_percent && (
                              <>≥ {item.threshold_percent}%</>
                            )}
                            {item.threshold_mode === "in_stock" && <>Наличие товара</>}
                            {!item.threshold_mode && <>—</>}
                          </div>
                        </div>
                      </div>

                      {/* Правая часть - график */}
                      <div className="flex-1 bg-muted/30 rounded-lg border flex flex-col">
                        <div className="flex items-center justify-between gap-2 px-3 py-1.5 border-b">
                          <span className="text-xs font-medium text-muted-foreground">
                            График цен
                          </span>
                          {historyQuery?.isLoading && (
                            <IconLoader2 className="size-3 animate-spin text-muted-foreground" />
                          )}
                        </div>
                        <div className="flex-1 p-2">
                          <MiniPriceChart
                            data={chartData}
                            itemId={item.id}
                            priceChange={priceChange}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>

        {/* Диалог деталей товара */}
        <WatchItemDetailsDialog
          itemId={selectedItemId}
          open={isDetailsOpen}
          onOpenChange={setIsDetailsOpen}
        />
      </div>
    </TooltipProvider>
  )
}
