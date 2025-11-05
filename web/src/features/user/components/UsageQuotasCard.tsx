import { Eye, MousePointerClick } from "lucide-react"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

export interface UsageQuotasCardProps {
  quotas: {
    max_watch_items: number
    max_manual_checks_per_day: number
  }
}

export function UsageQuotasCard({ quotas }: UsageQuotasCardProps) {
  // Format numbers with thousand separators
  const formatNumber = (num: number): string => {
    return num.toLocaleString("ru-RU")
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Использование и квоты</CardTitle>
        <CardDescription>Лимиты вашего аккаунта</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid gap-4 sm:grid-cols-2">
          {/* Max Watch Items Quota */}
          <div className="flex items-start gap-3 rounded-lg border p-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10">
              <Eye className="h-5 w-5 text-primary" />
            </div>
            <div className="flex-1">
              <p className="text-sm font-medium text-muted-foreground">
                Максимум отслеживаемых товаров
              </p>
              <p className="text-2xl font-bold">{formatNumber(quotas.max_watch_items)}</p>
            </div>
          </div>

          {/* Max Manual Checks Per Day Quota */}
          <div className="flex items-start gap-3 rounded-lg border p-4">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10">
              <MousePointerClick className="h-5 w-5 text-primary" />
            </div>
            <div className="flex-1">
              <p className="text-sm font-medium text-muted-foreground">Ручных проверок в день</p>
              <p className="text-2xl font-bold">{formatNumber(quotas.max_manual_checks_per_day)}</p>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
