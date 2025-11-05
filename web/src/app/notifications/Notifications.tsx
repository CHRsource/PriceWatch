import { IconBell, IconCheck, IconX } from "@tabler/icons-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { usePageTitle } from "@/hooks/use-page-title"

// Временный скелетон для одного уведомления
function NotificationSkeleton() {
  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex items-start gap-4">
          <Skeleton className="size-10 rounded-full shrink-0" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-3 w-1/2" />
            <Skeleton className="h-3 w-full" />
          </div>
          <Skeleton className="size-8 rounded" />
        </div>
      </CardContent>
    </Card>
  )
}

export default function Notifications() {
  usePageTitle("Уведомления")

  // TODO: Подключить реальный API для получения уведомлений
  const isLoading = true

  return (
    <>
      {/* Заголовок */}
      <div className="flex items-center justify-between px-4 lg:px-6">
        <div>
          <h1 className="text-2xl font-bold">Уведомления</h1>
          <p className="text-sm text-muted-foreground">
            Отслеживайте изменения цен и доступности товаров
          </p>
        </div>
        <Button variant="outline" size="sm">
          <IconCheck className="size-4" />
          Отметить все прочитанными
        </Button>
      </div>

      {/* Вкладки для фильтрации */}
      <div className="px-4 lg:px-6 flex flex-col justify-center min-h-[100px]">
        <Tabs defaultValue="all">
          <TabsList>
            <TabsTrigger value="all">
              Все <Badge variant="secondary">0</Badge>
            </TabsTrigger>
            <TabsTrigger value="unread">
              Непрочитанные <Badge variant="secondary">0</Badge>
            </TabsTrigger>
            <TabsTrigger value="read">Прочитанные</TabsTrigger>
          </TabsList>

          <TabsContent value="all" className="mt-6 space-y-4">
            {isLoading ? (
              <>
                <NotificationSkeleton />
                <NotificationSkeleton />
                <NotificationSkeleton />
                <NotificationSkeleton />
              </>
            ) : (
              <Card>
                <CardHeader className="text-center py-12">
                  <div className="flex justify-center mb-4">
                    <div className="size-16 rounded-full bg-muted flex items-center justify-center">
                      <IconBell className="size-8 text-muted-foreground" />
                    </div>
                  </div>
                  <CardTitle>Нет уведомлений</CardTitle>
                  <CardDescription>
                    Здесь будут отображаться уведомления об изменении цен и наличии товаров
                  </CardDescription>
                </CardHeader>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="unread" className="mt-6 space-y-4">
            <Card>
              <CardHeader className="text-center py-12">
                <div className="flex justify-center mb-4">
                  <div className="size-16 rounded-full bg-muted flex items-center justify-center">
                    <IconCheck className="size-8 text-muted-foreground" />
                  </div>
                </div>
                <CardTitle>Все прочитано</CardTitle>
                <CardDescription>У вас нет непрочитанных уведомлений</CardDescription>
              </CardHeader>
            </Card>
          </TabsContent>

          <TabsContent value="read" className="mt-6 space-y-4">
            <Card>
              <CardHeader className="text-center py-12">
                <div className="flex justify-center mb-4">
                  <div className="size-16 rounded-full bg-muted flex items-center justify-center">
                    <IconX className="size-8 text-muted-foreground" />
                  </div>
                </div>
                <CardTitle>Нет прочитанных</CardTitle>
                <CardDescription>Прочитанные уведомления будут отображаться здесь</CardDescription>
              </CardHeader>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </>
  )
}
