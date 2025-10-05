import { IconDeviceDesktop, IconMoon, IconSun } from "@tabler/icons-react"
import { useTheme } from "next-themes"

import { Button } from "@/components/ui/button"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"

export function ModeToggle() {
  const { setTheme, theme } = useTheme()

  const cycleTheme = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    
    // Cycle: light → dark → system → light
    if (theme === "light") {
      setTheme("dark")
    } else if (theme === "dark") {
      setTheme("system")
    } else {
      setTheme("light")
    }
  }

  const getThemeIcon = () => {
    if (theme === "light") return <IconSun className="size-4" />
    if (theme === "dark") return <IconMoon className="size-4" />
    return <IconDeviceDesktop className="size-4" />
  }

  const getThemeLabel = () => {
    if (theme === "light") return "Светлая"
    if (theme === "dark") return "Темная"
    return "Системная"
  }

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          onClick={cycleTheme}
          className="text-muted-foreground hover:text-foreground size-8 shrink-0"
        >
          {getThemeIcon()}
          <span className="sr-only">Переключить тему</span>
        </Button>
      </TooltipTrigger>
      <TooltipContent>
        {getThemeLabel()}
      </TooltipContent>
    </Tooltip>
  )
}
