"use client"

import { Area, AreaChart, YAxis } from "recharts"

import {
  type ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart"

interface MiniPriceChartProps {
  data: Array<{ date: string; price: number }>
  itemId: string
  priceChange: number
}

const chartConfig = {
  price: {
    label: "Цена",
  },
} satisfies ChartConfig

export function MiniPriceChart({ data, itemId, priceChange }: MiniPriceChartProps) {
  const strokeColor = priceChange >= 0 ? "#22c55e" : "#ef4444"

  // Если данных нет или слишком мало, показываем заглушку
  if (!data || data.length === 0) {
    return (
      <div className="h-[100px] w-full flex items-center justify-center text-xs text-muted-foreground">
        Нет данных для отображения
      </div>
    )
  }

  // Вычисляем min и max для нормализации оси Y
  const prices = data.map((d) => d.price)
  const minPrice = Math.min(...prices)
  const maxPrice = Math.max(...prices)
  const padding = (maxPrice - minPrice) * 0.1 || 1 // 10% отступ сверху и снизу, минимум 1

  return (
    <ChartContainer config={chartConfig} className="h-[100px] w-full">
      <AreaChart data={data}>
        <defs>
          <linearGradient id={`gradient-${itemId}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor={strokeColor} stopOpacity={0.3} />
            <stop offset="95%" stopColor={strokeColor} stopOpacity={0} />
          </linearGradient>
        </defs>
        <YAxis domain={[minPrice - padding, maxPrice + padding]} hide />
        <ChartTooltip
          content={
            <ChartTooltipContent
              labelFormatter={(value, payload) => {
                if (!payload || !payload[0]) return value
                const dateStr = payload[0].payload.date
                const date = new Date(dateStr)
                if (isNaN(date.getTime())) return dateStr
                return date.toLocaleString("ru-RU", {
                  month: "short",
                  day: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                })
              }}
              formatter={(value) => `${Number(value).toLocaleString("ru-RU")} ₽`}
            />
          }
        />
        <Area
          type="monotone"
          dataKey="price"
          stroke={strokeColor}
          strokeWidth={2}
          fill={`url(#gradient-${itemId})`}
          isAnimationActive={false}
        />
      </AreaChart>
    </ChartContainer>
  )
}
