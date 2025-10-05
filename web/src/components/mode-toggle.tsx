import { IconMoon, IconSun } from "@tabler/icons-react"
import { useTheme } from "next-themes"
import { Button } from "@/components/ui/button"

export function ModeToggle() {
  const { setTheme, theme } = useTheme()

  const toggleTheme = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setTheme(theme === "light" ? "dark" : "light")
  }

  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={toggleTheme}
      className="text-muted-foreground hover:text-foreground size-8 shrink-0"
    >
      {theme === "light" ? (
        <IconMoon className="size-4" />
      ) : (
        <IconSun className="size-4" />
      )}
      <span className="sr-only">Переключить тему</span>
    </Button>
  )
}
