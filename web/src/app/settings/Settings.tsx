import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { ChevronRight } from "lucide-react"
import { Link, useNavigate } from "react-router-dom"
import { toast } from "sonner"

import { ROUTES } from "@/app/routes"
import { ErrorState } from "@/components/feedback/error-state"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { useAuth } from "@/contexts/AuthContext"
import type { ProfileFormData } from "@/features/user"
import {
  DeleteAccountDialog,
  ProfileForm,
  TelegramSettingsCard,
  UsageQuotasCard,
} from "@/features/user"
import { usePageTitle } from "@/hooks/use-page-title"
import { userAPI } from "@/lib/api"
import { handleApiError } from "@/lib/error-handler"

export default function Settings() {
  usePageTitle("Настройки")

  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const { logout, refreshUser } = useAuth()

  // Fetch user profile data
  const {
    data: user,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ["me"],
    queryFn: () => userAPI.getProfile(),
    staleTime: 5 * 60 * 1000, // 5 minutes
    retry: 1,
  })

  // Update profile mutation
  const updateProfileMutation = useMutation({
    mutationFn: (data: ProfileFormData) => userAPI.updateProfile(data),
    onSuccess: async () => {
      // Invalidate and refetch user profile query
      await queryClient.invalidateQueries({ queryKey: ["me"] })
      // Update AuthContext user data
      await refreshUser()
      toast.success("Профиль успешно обновлен")
    },
    onError: (err) => {
      const error = handleApiError(err)
      toast.error(error.message)
    },
  })

  const handleProfileSubmit = async (data: ProfileFormData) => {
    await updateProfileMutation.mutateAsync(data)
  }

  // Delete account mutation
  const deleteAccountMutation = useMutation({
    mutationFn: () => userAPI.deleteAccount(),
    onSuccess: () => {
      toast.success("Аккаунт успешно удален")
      // Logout and redirect to login page
      logout()
      navigate(ROUTES.LOGIN)
    },
    onError: (err) => {
      const error = handleApiError(err)
      toast.error(error.message)
    },
  })

  const handleAccountDelete = async () => {
    await deleteAccountMutation.mutateAsync()
  }

  return (
    <>
      {/* Breadcrumb Navigation */}
      <div className="px-4 lg:px-6">
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink asChild>
                <Link to={ROUTES.DASHBOARD}>Панель управления</Link>
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator>
              <ChevronRight className="size-4" />
            </BreadcrumbSeparator>
            <BreadcrumbItem>
              <BreadcrumbPage>Настройки</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      </div>

      {/* Page Header */}
      <div className="px-4 lg:px-6">
        <div>
          <h1 className="text-2xl font-bold mb-1">Настройки</h1>
          <p className="text-sm text-muted-foreground">
            Управляйте своим профилем и настройками аккаунта
          </p>
        </div>
      </div>

      {/* Loading State */}
      {isLoading && (
        <div className="px-4 lg:px-6">
          <div className="mx-auto max-w-4xl space-y-8">
            <Card>
              <CardHeader>
                <Skeleton className="h-6 w-32" />
                <Skeleton className="h-4 w-48" />
              </CardHeader>
              <CardContent className="space-y-4">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <Skeleton className="h-6 w-48" />
                <Skeleton className="h-4 w-64" />
              </CardHeader>
              <CardContent>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Skeleton className="h-24 w-full" />
                  <Skeleton className="h-24 w-full" />
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* Error State */}
      {isError && (
        <ErrorState
          title="Не удалось загрузить настройки"
          description={
            error instanceof Error ? error.message : "Произошла ошибка при загрузке данных"
          }
          onRetry={() => refetch()}
        />
      )}

      {/* Page Content */}
      {!isLoading && !isError && user && (
        <div className="px-4 lg:px-6">
          <div className="mx-auto max-w-4xl space-y-8">
            {/* Profile Section */}
            <section>
              <div className="mb-4">
                <h2 className="text-lg font-semibold">Профиль</h2>
                <p className="text-sm text-muted-foreground">Обновите информацию вашего профиля</p>
              </div>
              <Card>
                <CardContent>
                  <ProfileForm
                    defaultValues={{
                      email: user.email,
                      name: user.name,
                      timezone: user.timezone,
                      user_id: user.user_id,
                    }}
                    onSubmit={handleProfileSubmit}
                    isLoading={updateProfileMutation.isPending}
                  />
                </CardContent>
              </Card>
            </section>

            {/* Divider */}
            <div className="border-t" />

            {/* Telegram Settings Section */}
            <section>
              <div className="mb-4">
                <h2 className="text-lg font-semibold">Уведомления</h2>
                <p className="text-sm text-muted-foreground">
                  Настройте способы получения уведомлений о снижении цен
                </p>
              </div>
              <TelegramSettingsCard />
            </section>

            {/* Divider */}
            <div className="border-t" />

            {/* Usage & Quotas Section */}
            <section>
              <div className="mb-4">
                <h2 className="text-lg font-semibold">Использование и квоты</h2>
                <p className="text-sm text-muted-foreground">Лимиты вашего аккаунта</p>
              </div>
              <UsageQuotasCard quotas={user.quotas} />
            </section>

            {/* Divider */}
            <div className="border-t" />

            {/* Danger Zone Section */}
            <section>
              <div className="mb-4">
                <h2 className="text-lg font-semibold text-destructive">Опасная зона</h2>
              </div>
              <Card className="border-destructive/50">
                <CardHeader>
                  <h3 className="text-base font-medium">Удалить аккаунт</h3>
                  <p className="text-sm text-muted-foreground">
                    Безвозвратно удалить ваш аккаунт и все связанные данные
                  </p>
                </CardHeader>
                <CardContent>
                  <DeleteAccountDialog
                    onConfirm={handleAccountDelete}
                    isLoading={deleteAccountMutation.isPending}
                  />
                </CardContent>
              </Card>
            </section>
          </div>
        </div>
      )}
    </>
  )
}
