
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

interface SectionCardsProps {
  data: Array<{
    id: string
    status: string
    currentPrice: number
    previousPrice: number
    notificationCount: number
    lastCheckedAt: string
  }>
}

export function SectionCards({ data }: SectionCardsProps) {
  const totalItems = data.length
  const activeItems = data.filter(item => item.status === 'active').length

  // Уведомления за последние 24 часа (в mock данных считаем последние записи)
  const notifications24h = data.reduce((sum, item) => {
    // В реальном API здесь будет фильтрация по дате
    // Для mock данных берем уведомления, если lastCheckedAt за последние 24ч
    const lastCheck = new Date(item.lastCheckedAt)
    const now = new Date()
    const diffHours = (now.getTime() - lastCheck.getTime()) / (1000 * 60 * 60)
    return diffHours <= 24 ? sum + item.notificationCount : sum
  }, 0)


  return (
    <div className="*:data-[slot=card]:from-primary/5 *:data-[slot=card]:to-card dark:*:data-[slot=card]:bg-card grid grid-cols-1 gap-4 px-4 *:data-[slot=card]:bg-gradient-to-t *:data-[slot=card]:shadow-xs lg:px-6 @xl/main:grid-cols-2 @5xl/main:grid-cols-3">
      <Card className="@container/card">
        <CardHeader>
          <CardDescription>Добавлено товаров</CardDescription>
          <CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">
            {totalItems}
          </CardTitle>
        </CardHeader>
      </Card>
      <Card className="@container/card">
        <CardHeader>
          <CardDescription>Активных отслеживаний</CardDescription>
          <CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">
            {activeItems}
          </CardTitle>
        </CardHeader>
      </Card>
      <Card className="@container/card">
        <CardHeader>
          <CardDescription>Уведомления за 24ч</CardDescription>
          <CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">
            {notifications24h}
          </CardTitle>
        </CardHeader>
      </Card>
    </div>
  )
}
