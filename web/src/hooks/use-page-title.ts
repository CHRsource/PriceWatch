import { useEffect } from "react"

/**
 * Hook to set the document title for the current page
 * @param title - The title to set (will be appended with " - PriceWatch")
 */
export function usePageTitle(title: string) {
  useEffect(() => {
    const previousTitle = document.title
    document.title = title ? `${title} - PriceWatch` : "PriceWatch"

    return () => {
      document.title = previousTitle
    }
  }, [title])
}
