import { Button } from "@/components/ui/button"
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import { useIsMobile } from "@/hooks/use-mobile"
import { type WatchItemDisplay } from "@/lib/schemas/watch-item"

export function TableCellViewer({ item }: { item: WatchItemDisplay }) {
  const isMobile = useIsMobile()

  return (
    <Drawer direction={isMobile ? "bottom" : "right"}>
      <DrawerTrigger asChild>
        <Button variant="link" className="text-foreground w-fit px-0 text-left">
          {item.productName || item.url}
        </Button>
      </DrawerTrigger>
      <DrawerContent>
        <DrawerHeader className="gap-1">
          <DrawerTitle>{item.productName || "Наблюдение за товаром"}</DrawerTitle>
          <DrawerDescription>
            {item.domain} •{" "}
            {item.threshold_mode === "in_stock" ? "Отслеживание наличия" : "Отслеживание цены"}
          </DrawerDescription>
        </DrawerHeader>
        <div className="flex flex-col gap-4 overflow-y-auto px-4 pb-4 text-sm">
          <div className="space-y-4">
            <div>
              <Label className="text-xs text-muted-foreground">URL товара</Label>
              <p className="text-sm break-all">{item.url}</p>
            </div>

            <Separator />

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-xs text-muted-foreground">Магазин</Label>
                <p className="text-sm">{item.domain}</p>
              </div>
              <div>
                <Label className="text-xs text-muted-foreground">Тип</Label>
                <p className="text-sm">{item.threshold_mode === "in_stock" ? "Наличие" : "Цена"}</p>
              </div>
            </div>

            <Separator />

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-xs text-muted-foreground">Статус</Label>
                <p className="text-sm">{item.status === "active" ? "Активно" : "На паузе"}</p>
              </div>
              <div>
                <Label className="text-xs text-muted-foreground">Интервал проверки</Label>
                <p className="text-sm">{item.check_interval_min} мин</p>
              </div>
            </div>

            <Separator />

            {item.currentPrice && (
              <>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-xs text-muted-foreground">Текущая цена</Label>
                    <p className="text-sm font-medium">
                      {new Intl.NumberFormat("ru-RU", {
                        style: "currency",
                        currency: item.currency || "RUB",
                      }).format(item.currentPrice)}
                    </p>
                  </div>
                  {item.previousPrice && (
                    <div>
                      <Label className="text-xs text-muted-foreground">Предыдущая цена</Label>
                      <p className="text-sm">
                        {new Intl.NumberFormat("ru-RU", {
                          style: "currency",
                          currency: item.currency || "RUB",
                        }).format(item.previousPrice)}
                      </p>
                    </div>
                  )}
                </div>
                <Separator />
              </>
            )}

            <div>
              <Label className="text-xs text-muted-foreground">Условие уведомления</Label>
              {item.threshold_mode === "below" && item.threshold_value && (
                <p className="text-sm">
                  Цена ниже {item.threshold_value} {item.threshold_currency || "RUB"}
                </p>
              )}
              {item.threshold_mode === "change_pct" && item.threshold_percent && (
                <p className="text-sm">Изменение на {item.threshold_percent}%</p>
              )}
              {item.threshold_mode === "in_stock" && <p className="text-sm">Появление в наличии</p>}
            </div>

            <Separator />

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-xs text-muted-foreground">Создано</Label>
                <p className="text-sm">
                  {new Date(item.created_at).toLocaleDateString("ru-RU", {
                    day: "2-digit",
                    month: "2-digit",
                    year: "numeric",
                  })}
                </p>
              </div>
              <div>
                <Label className="text-xs text-muted-foreground">Последняя проверка</Label>
                <p className="text-sm">
                  {item.last_checked_at
                    ? new Date(item.last_checked_at).toLocaleDateString("ru-RU", {
                        day: "2-digit",
                        month: "2-digit",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })
                    : "Еще не проверялось"}
                </p>
              </div>
            </div>
          </div>
        </div>
        <DrawerFooter>
          <DrawerClose asChild>
            <Button variant="outline">Закрыть</Button>
          </DrawerClose>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  )
}
