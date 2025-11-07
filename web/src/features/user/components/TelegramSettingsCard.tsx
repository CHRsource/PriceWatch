import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { Check, Copy, ExternalLink, Loader2 } from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { notificationAPI } from "@/lib/api"
import { handleApiError } from "@/lib/error-handler"

export interface TelegramSettingsCardProps {
  className?: string
}

export function TelegramSettingsCard({ className }: TelegramSettingsCardProps) {
  const queryClient = useQueryClient()
  const [showDeepLink, setShowDeepLink] = useState(false)
  const [deepLink, setDeepLink] = useState<string>("")
  const [copiedLink, setCopiedLink] = useState(false)

  // Fetch notification preferences
  const {
    data: preferences,
    isLoading,
    isError,
    error,
  } = useQuery({
    queryKey: ["notification-preferences"],
    queryFn: () => notificationAPI.getPreferences(),
    staleTime: 30 * 1000, // 30 seconds
  })

  // Request Telegram link mutation
  const requestLinkMutation = useMutation({
    mutationFn: () => notificationAPI.requestTelegramLink(),
    onSuccess: (data) => {
      setDeepLink(data.deepLink)
      setShowDeepLink(true)
      toast.success("Deep link для подключения создан")
    },
    onError: (err) => {
      const error = handleApiError(err)
      toast.error(error.message)
    },
  })

  // Disconnect Telegram mutation
  const disconnectMutation = useMutation({
    mutationFn: () =>
      notificationAPI.updatePreferences({
        channels: { telegram: false },
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notification-preferences"] })
      toast.success("Telegram отключен")
      setShowDeepLink(false)
      setDeepLink("")
    },
    onError: (err) => {
      const error = handleApiError(err)
      toast.error(error.message)
    },
  })

  // Test Telegram notification mutation
  const testNotificationMutation = useMutation({
    mutationFn: () => notificationAPI.sendTestTelegram(),
    onSuccess: () => {
      toast.success("Тестовое уведомление отправлено в Telegram")
    },
    onError: (err) => {
      const error = handleApiError(err)
      toast.error(error.message)
    },
  })

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(deepLink)
      setCopiedLink(true)
      toast.success("Ссылка скопирована в буфер обмена")
      setTimeout(() => setCopiedLink(false), 2000)
    } catch {
      toast.error("Не удалось скопировать ссылку")
    }
  }

  const handleOpenLink = () => {
    window.open(deepLink, "_blank", "noopener,noreferrer")
  }

  const handleConnect = async () => {
    await requestLinkMutation.mutateAsync()
  }

  const handleDisconnect = async () => {
    await disconnectMutation.mutateAsync()
  }

  const handleTestNotification = async () => {
    await testNotificationMutation.mutateAsync()
  }

  const isTelegramConnected = preferences?.channels.telegram ?? false

  if (isLoading) {
    return (
      <Card className={className}>
        <CardHeader>
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-4 w-64" />
        </CardHeader>
        <CardContent className="space-y-4">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
        </CardContent>
      </Card>
    )
  }

  if (isError) {
    return (
      <Card className={className}>
        <CardHeader>
          <CardTitle>Telegram уведомления</CardTitle>
          <CardDescription className="text-destructive">
            {error instanceof Error ? error.message : "Не удалось загрузить настройки"}
          </CardDescription>
        </CardHeader>
      </Card>
    )
  }

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle>Telegram уведомления</CardTitle>
        <CardDescription>Получайте уведомления о снижении цен в Telegram</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Connection Status */}
        <div className="flex items-center justify-between">
          <div className="space-y-0.5">
            <div className="text-sm font-medium">Статус подключения</div>
            <div className="text-sm text-muted-foreground">
              {isTelegramConnected ? (
                <span className="text-green-600 dark:text-green-500">✓ Подключено</span>
              ) : (
                <span className="text-muted-foreground">Не подключено</span>
              )}
            </div>
          </div>
          {isTelegramConnected ? (
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={handleTestNotification}
                disabled={testNotificationMutation.isPending}
              >
                {testNotificationMutation.isPending && <Loader2 className="size-4 animate-spin" />}
                Тест
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleDisconnect}
                disabled={disconnectMutation.isPending}
              >
                {disconnectMutation.isPending && <Loader2 className="size-4 animate-spin" />}
                Отключить
              </Button>
            </div>
          ) : (
            <Button onClick={handleConnect} disabled={requestLinkMutation.isPending} size="sm">
              {requestLinkMutation.isPending && <Loader2 className="size-4 animate-spin" />}
              Подключить
            </Button>
          )}
        </div>

        {/* Deep Link Section */}
        {showDeepLink && deepLink && !isTelegramConnected && (
          <div className="space-y-3 rounded-lg border bg-muted/50 p-4">
            <div className="space-y-1">
              <div className="text-sm font-medium">Ссылка для подключения</div>
              <p className="text-xs text-muted-foreground">
                Откройте эту ссылку в Telegram для подключения уведомлений
              </p>
            </div>

            <div className="flex gap-2">
              <div className="flex-1 overflow-hidden rounded-md border bg-background px-3 py-2 text-xs font-mono">
                <div className="truncate">{deepLink}</div>
              </div>
              <Button variant="outline" size="sm" onClick={handleCopyLink}>
                {copiedLink ? <Check className="size-4" /> : <Copy className="size-4" />}
              </Button>
              <Button variant="default" size="sm" onClick={handleOpenLink}>
                <ExternalLink className="size-4" />
                Открыть
              </Button>
            </div>

            <p className="text-xs text-muted-foreground">
              После перехода по ссылке нажмите кнопку "Start" в боте
            </p>
          </div>
        )}

        {/* Instructions */}
        {!isTelegramConnected && !showDeepLink && (
          <div className="rounded-lg bg-muted/50 p-4 text-sm text-muted-foreground">
            <p className="mb-2 font-medium text-foreground">Как подключить:</p>
            <ol className="ml-4 space-y-1 list-decimal">
              <li>Нажмите кнопку "Подключить"</li>
              <li>Откройте сгенерированную ссылку в Telegram</li>
              <li>Нажмите "Start" в боте</li>
              <li>Готово! Вы будете получать уведомления в Telegram</li>
            </ol>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
