import { IconPencil } from "@tabler/icons-react"
import { useState } from "react"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import type { UpdateWatchItemPayload } from "@/lib/api"

import { useUpdateWatchItem } from "../hooks/use-watch-items"
import type { WatchItemFormData } from "./watch-item-form"
import { WatchItemForm } from "./watch-item-form"

interface EditItemDialogProps {
  itemId: string
  defaultValues?: Partial<WatchItemFormData>
  trigger?: React.ReactNode
}

export function EditItemDialog({ itemId, defaultValues, trigger }: EditItemDialogProps) {
  const [open, setOpen] = useState(false)
  const updateMutation = useUpdateWatchItem()

  const handleSubmit = (data: WatchItemFormData) => {
    // Extract domain from URL if URL is provided
    let domain: string | undefined
    if (data.url) {
      try {
        const url = new URL(data.url)
        domain = url.hostname.replace(/^www\./, "")
      } catch {
        // Invalid URL, let the API handle validation
      }
    }

    const payload: UpdateWatchItemPayload = {
      url: data.url,
      threshold_mode: data.thresholdMode,
      check_interval_min: data.checkIntervalMin,
      status: data.status,
    }

    if (domain) {
      payload.domain = domain
    }

    // Add threshold-specific fields based on mode
    if (data.thresholdMode === "below") {
      payload.threshold_value = data.thresholdValue!
      payload.threshold_currency = "RUB"
    } else if (data.thresholdMode === "change_pct") {
      payload.threshold_percent = data.thresholdPercent!
    }
    // in_stock mode doesn't need additional fields

    updateMutation.mutate(
      { id: itemId, payload },
      {
        onSuccess: () => {
          setOpen(false)
        },
      }
    )
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button variant="ghost" size="sm">
            <IconPencil className="size-4" />
            Редактировать
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>Редактирование наблюдения</DialogTitle>
          <DialogDescription>Измените настройки отслеживания товара</DialogDescription>
        </DialogHeader>
        <WatchItemForm
          defaultValues={defaultValues}
          onSubmit={handleSubmit}
          isLoading={updateMutation.isPending}
        />
      </DialogContent>
    </Dialog>
  )
}
