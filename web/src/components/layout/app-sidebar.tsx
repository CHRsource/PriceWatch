import { IconBell, IconEye, IconHelp, IconReceipt, IconShoppingBag } from "@tabler/icons-react"
import * as React from "react"
import { Link, useLocation } from "react-router-dom"

import { NavMain } from "@/components/layout/nav-main"
import { NavSecondary } from "@/components/layout/nav-secondary"
import { NavUser } from "@/components/layout/nav-user"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"
import { useAuth } from "@/contexts/AuthContext"

const navMain = [
  {
    title: "Все наблюдения",
    url: "/dashboard",
    icon: IconEye,
  },
  {
    title: "История цен",
    url: "/price-history",
    icon: IconReceipt,
  },
  {
    title: "Уведомления",
    url: "/notifications",
    icon: IconBell,
  },
]

const navSecondary = [
  {
    title: "Помощь",
    url: "/help",
    icon: IconHelp,
  },
]

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const { user } = useAuth()
  const location = useLocation()

  // Формируем данные пользователя для NavUser
  const userData = user
    ? {
        name: user.name || user.email.split("@")[0],
        email: user.email,
        avatar: "/avatars/user.jpg",
      }
    : {
        name: "Гость",
        email: "",
        avatar: "/avatars/user.jpg",
      }

  return (
    <Sidebar collapsible="offcanvas" {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton asChild className="data-[slot=sidebar-menu-button]:!p-1.5">
              <Link to="/dashboard">
                <IconShoppingBag className="!size-5" />
                <span className="text-base font-semibold">PriceWatch</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <NavMain items={navMain} currentPath={location.pathname} />
        <NavSecondary items={navSecondary} className="mt-auto" />
      </SidebarContent>
      <SidebarFooter>
        <NavUser user={userData} />
      </SidebarFooter>
    </Sidebar>
  )
}
