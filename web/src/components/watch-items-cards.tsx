"use client"

import {
    IconAlertCircle,
    IconCircleCheckFilled,
    IconClock,
    IconDotsVertical,
    IconPlayerPause,
    IconPlayerPlay,
    IconReload,
    IconTrash,
} from "@tabler/icons-react"
import { toast } from "sonner"

import { type WatchItem } from "@/lib/schemas/watch-item"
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
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from "@/components/ui/tooltip"
import { MiniPriceChart } from "@/components/mini-price-chart"

interface WatchItemsCardsProps {
    data: WatchItem[]
}

// Генерируем mock данные графика для каждого товара
const generateMockChartData = (currentPrice: number, previousPrice: number) => {
    const data = []
    const diff = previousPrice - currentPrice
    const step = diff / 10
    const now = new Date()

    for (let i = 11; i >= 0; i--) {
        const date = new Date(now.getTime() - i * 60 * 60 * 1000) // каждый час назад
        const price = previousPrice - (step * (11 - i)) + (Math.random() * 2000 - 1000)
        data.push({
            date: date.toISOString(),
            price: Math.max(price, currentPrice * 0.8) // не даем цене уходить слишком низко
        })
    }

    return data
}

export function WatchItemsCards({ data }: WatchItemsCardsProps) {
    return (
        <TooltipProvider>
            <div className="flex flex-col gap-4 px-4 lg:px-6">
                <h2 className="text-lg font-semibold">Товары с графиками</h2>
                <div className="grid grid-cols-1 gap-3">
                    {data.map((item) => {
                        const chartData = generateMockChartData(item.currentPrice, item.previousPrice)
                        const priceChange = item.previousPrice - item.currentPrice
                        const priceChangePercent = item.previousPrice > 0
                            ? ((priceChange / item.previousPrice) * 100).toFixed(1)
                            : '0'

                        const lastCheckDate = new Date(item.lastCheckedAt)
                        const timeAgo = lastCheckDate.toLocaleTimeString('ru-RU', {
                            hour: '2-digit',
                            minute: '2-digit'
                        })

                        return (
                            <Card key={item.id} className="overflow-hidden transition-colors hover:bg-muted/50 py-1">
                                <CardContent className="p-4">
                                    <div className="flex flex-col gap-3">
                                        {/* Первый ряд: Заголовок и кнопки */}
                                        <div className="flex items-center justify-between gap-2">
                                            <div className="flex items-center gap-3 flex-1 min-w-0">
                                                <h3 className="font-medium text-l line-clamp-1">
                                                    {item.productName}
                                                </h3>
                                                <Badge
                                                    variant="outline"
                                                    className={item.domain === "ozon.ru" ? "bg-blue-500/10 text-blue-500" : "bg-purple-500/10 text-purple-500"}
                                                >
                                                    {item.domain === "ozon.ru" ? "OZON" : "WB"}
                                                </Badge>
                                            </div>

                                            {/* Кнопки действий */}
                                            <div className="flex items-center gap-2">
                                                <Tooltip>
                                                    <TooltipTrigger asChild>
                                                        <Button
                                                            variant="outline"
                                                            size="icon"
                                                            className="size-8"
                                                        >
                                                            {item.status === 'active' ? (
                                                                <IconPlayerPause className="size-4" />
                                                            ) : (
                                                                <IconPlayerPlay className="size-4" />
                                                            )}
                                                        </Button>
                                                    </TooltipTrigger>
                                                    <TooltipContent>
                                                        <p>{item.status === 'active' ? 'Приостановить' : 'Возобновить'}</p>
                                                    </TooltipContent>
                                                </Tooltip>
                                                <Tooltip>
                                                    <TooltipTrigger asChild>
                                                        <Button
                                                            variant="outline"
                                                            size="icon"
                                                            className="size-8"
                                                            onClick={() => {
                                                                toast.promise(
                                                                    new Promise((resolve) => setTimeout(resolve, 1000)),
                                                                    {
                                                                        loading: 'Запуск проверки...',
                                                                        success: 'Проверка запущена',
                                                                        error: 'Ошибка',
                                                                    }
                                                                )
                                                            }}
                                                        >
                                                            <IconReload className="size-4" />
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
                                                        >
                                                            <IconDotsVertical className="size-4" />
                                                        </Button>
                                                    </DropdownMenuTrigger>
                                                    <DropdownMenuContent align="end" className="w-48">
                                                        <DropdownMenuItem>
                                                            Редактировать
                                                        </DropdownMenuItem>
                                                        <DropdownMenuItem>
                                                            Открыть детали
                                                        </DropdownMenuItem>
                                                        <DropdownMenuSeparator />
                                                        <DropdownMenuItem className="text-destructive">
                                                            <IconTrash className="size-4" />
                                                            Удалить
                                                        </DropdownMenuItem>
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
                                                        {item.inStock ? (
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
                                                            {item.currentPrice.toLocaleString('ru-RU')} ₽
                                                        </div>
                                                        {priceChange !== 0 && (
                                                            <div className={`text-xs font-medium ${priceChange > 0 ? 'text-green-500' : 'text-red-500'}`}>
                                                                {priceChange > 0 ? '↓' : '↑'} {Math.abs(priceChange).toLocaleString('ru-RU')} ₽ ({priceChangePercent}%)
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Правая часть - график */}
                                            <div className="flex-1 bg-muted/30 rounded-lg border flex flex-col">
                                                <div className="flex items-center justify-between gap-2 px-3 py-1.5 border-b bg-muted/50">
                                                    <span className="text-xs font-medium text-muted-foreground">График цен</span>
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
            </div>
        </TooltipProvider>
    )
}
