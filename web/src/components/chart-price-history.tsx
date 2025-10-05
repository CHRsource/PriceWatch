"use client"

import * as React from "react"
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts"

import { useIsMobile } from "@/hooks/use-mobile"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  type ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@/components/ui/toggle-group"

const chartData = [
  { date: "2024-09-15", price: 199990 },
  { date: "2024-09-16", price: 199990 },
  { date: "2024-09-17", price: 197990 },
  { date: "2024-09-18", price: 197990 },
  { date: "2024-09-19", price: 195990 },
  { date: "2024-09-20", price: 195990 },
  { date: "2024-09-21", price: 195990 },
  { date: "2024-09-22", price: 193990 },
  { date: "2024-09-23", price: 193990 },
  { date: "2024-09-24", price: 191990 },
  { date: "2024-09-25", price: 191990 },
  { date: "2024-09-26", price: 191990 },
  { date: "2024-09-27", price: 189990 },
  { date: "2024-09-28", price: 189990 },
  { date: "2024-09-29", price: 189990 },
  { date: "2024-09-30", price: 189990 },
  { date: "2024-10-01", price: 189990 },
  { date: "2024-10-02", price: 189990 },
  { date: "2024-10-03", price: 189990 },
  { date: "2024-10-04", price: 189990 },
]

const chartConfig = {
  price: {
    label: "Цена",
    color: "var(--primary)",
  },
} satisfies ChartConfig

export function ChartPriceHistory() {
  const isMobile = useIsMobile()
  const [timeRange, setTimeRange] = React.useState("30d")

  React.useEffect(() => {
    if (isMobile) {
      setTimeRange("7d")
    }
  }, [isMobile])

  const filteredData = chartData.filter((item) => {
    const date = new Date(item.date)
    const referenceDate = new Date("2024-10-04")
    let daysToSubtract = 30
    if (timeRange === "90d") {
      daysToSubtract = 90
    } else if (timeRange === "7d") {
      daysToSubtract = 7
    }
    const startDate = new Date(referenceDate)
    startDate.setDate(startDate.getDate() - daysToSubtract)
    return date >= startDate
  })

  const minPrice = Math.min(...filteredData.map(d => d.price))
  const maxPrice = Math.max(...filteredData.map(d => d.price))
  const currentPrice = filteredData[filteredData.length - 1]?.price || 0
  const firstPrice = filteredData[0]?.price || 0
  const priceChange = firstPrice - currentPrice
  const priceChangePercent = firstPrice > 0 ? ((priceChange / firstPrice) * 100).toFixed(1) : '0'

  return (
    <Card className="@container/card">
      <CardHeader>
        <CardTitle>История цен</CardTitle>
        <CardDescription>
          <span className="hidden @[540px]/card:block">
            Динамика изменения цены за последние {timeRange === "7d" ? "7 дней" : timeRange === "30d" ? "30 дней" : "90 дней"}
          </span>
          <span className="@[540px]/card:hidden">
            {timeRange === "7d" ? "7 дней" : timeRange === "30d" ? "30 дней" : "90 дней"}
          </span>
        </CardDescription>
        <CardAction>
          <ToggleGroup
            type="single"
            value={timeRange}
            onValueChange={setTimeRange}
            variant="outline"
            className="hidden *:data-[slot=toggle-group-item]:!px-4 @[767px]/card:flex"
          >
            <ToggleGroupItem value="7d">7 дней</ToggleGroupItem>
            <ToggleGroupItem value="30d">30 дней</ToggleGroupItem>
            <ToggleGroupItem value="90d">90 дней</ToggleGroupItem>
          </ToggleGroup>
          <Select value={timeRange} onValueChange={setTimeRange}>
            <SelectTrigger
              className="flex w-40 **:data-[slot=select-value]:block **:data-[slot=select-value]:truncate @[767px]/card:hidden"
              size="sm"
              aria-label="Выберите период"
            >
              <SelectValue placeholder="30 дней" />
            </SelectTrigger>
            <SelectContent className="rounded-xl">
              <SelectItem value="7d" className="rounded-lg">
                7 дней
              </SelectItem>
              <SelectItem value="30d" className="rounded-lg">
                30 дней
              </SelectItem>
              <SelectItem value="90d" className="rounded-lg">
                90 дней
              </SelectItem>
            </SelectContent>
          </Select>
        </CardAction>
      </CardHeader>
      <CardContent className="px-2 pt-4 sm:px-6 sm:pt-6">
        <div className="mb-4 flex items-center justify-between text-sm">
          <div>
            <div className="text-muted-foreground">Текущая цена</div>
            <div className="text-2xl font-semibold tabular-nums">
              {currentPrice.toLocaleString('ru-RU')} ₽
            </div>
          </div>
          <div className="text-right">
            <div className="text-muted-foreground">Изменение</div>
            <div className={`text-lg font-semibold tabular-nums ${priceChange > 0 ? 'text-green-500' : priceChange < 0 ? 'text-red-500' : ''}`}>
              {priceChange > 0 ? '−' : priceChange < 0 ? '+' : ''}{Math.abs(priceChange).toLocaleString('ru-RU')} ₽ ({priceChangePercent}%)
            </div>
          </div>
        </div>
        <ChartContainer
          config={chartConfig}
          className="aspect-auto h-[250px] w-full"
        >
          <AreaChart data={filteredData}>
            <defs>
              <linearGradient id="fillPrice" x1="0" y1="0" x2="0" y2="1">
                <stop
                  offset="5%"
                  stopColor="var(--color-price)"
                  stopOpacity={0.8}
                />
                <stop
                  offset="95%"
                  stopColor="var(--color-price)"
                  stopOpacity={0.1}
                />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} />
            <XAxis
              dataKey="date"
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              minTickGap={32}
              tickFormatter={(value) => {
                const date = new Date(value)
                return date.toLocaleDateString("ru-RU", {
                  month: "short",
                  day: "numeric",
                })
              }}
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              domain={[minPrice - 5000, maxPrice + 5000]}
              tickFormatter={(value) => `${(value / 1000).toFixed(0)}k`}
            />
            <ChartTooltip
              cursor={false}
              content={
                <ChartTooltipContent
                  labelFormatter={(value) => {
                    return new Date(value).toLocaleDateString("ru-RU", {
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                    })
                  }}
                  formatter={(value) => `${Number(value).toLocaleString('ru-RU')} ₽`}
                  indicator="dot"
                />
              }
            />
            <Area
              dataKey="price"
              type="monotone"
              fill="url(#fillPrice)"
              stroke="var(--color-price)"
              strokeWidth={2}
            />
          </AreaChart>
        </ChartContainer>
      </CardContent>
    </Card>
  )
}
