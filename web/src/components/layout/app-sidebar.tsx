import { IconBell, IconEye, IconHelp, IconReceipt, IconShoppingBag } from "@tabler/icons-react"
import * as React from "react"
import { Link } from "react-router-dom"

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

const data = {
  user: {
    name: "Иван Петров",
    email: "ivan@example.com",
    avatar: "/avatars/user.jpg",
  },
  navMain: [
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
  ],
  navSecondary: [
    {
      title: "Помощь",
      url: "/help",
      icon: IconHelp,
    },
  ],
}

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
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
        <NavMain items={data.navMain} />
        <NavSecondary items={data.navSecondary} className="mt-auto" />
      </SidebarContent>
      <SidebarFooter>
        <NavUser user={data.user} />
      </SidebarFooter>
    </Sidebar>
  )
}
