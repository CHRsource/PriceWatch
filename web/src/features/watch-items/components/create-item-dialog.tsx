import { IconPlus } from "@tabler/icons-react"
import { type ReactNode, useState } from "react"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import type { CreateWatchItemPayload } from "@/lib/api"

import { useCreateWatchItem } from "../hooks/use-watch-items"
import type { WatchItemFormData } from "./watch-item-form"
import { WatchItemForm } from "./watch-item-form"

type CreateItemDialogProps = {
  trigger?: ReactNode
}

export function CreateItemDialog({ trigger }: CreateItemDialogProps) {
  const [open, setOpen] = useState(false)
  const createMutation = useCreateWatchItem()

  const handleSubmit = (data: WatchItemFormData) => {
    // Extract domain from URL
    const url = new URL(data.url)
    const domain = url.hostname.replace(/^www\./, "")

    const payload: CreateWatchItemPayload = {
      url: data.url,
      domain,
      threshold_mode: data.thresholdMode,
      check_interval_min: data.checkIntervalMin,
    }

    // Add threshold-specific fields based on mode
    if (data.thresholdMode === "below") {
      payload.threshold_value = data.thresholdValue!
      payload.threshold_currency = "RUB"
    } else if (data.thresholdMode === "change_pct") {
      payload.threshold_percent = data.thresholdPercent!
    }
    // in_stock mode doesn't need additional fields

    createMutation.mutate(payload, {
      onSuccess: () => {
        setOpen(false)
      },
    })
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger ?? (
          <Button>
            <IconPlus className="size-4" />
            Добавить товар
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>Новое наблюдение</DialogTitle>
          <DialogDescription>
            Добавьте новый товар для отслеживания цены или наличия
          </DialogDescription>
        </DialogHeader>
        <WatchItemForm onSubmit={handleSubmit} isLoading={createMutation.isPending} />
      </DialogContent>
    </Dialog>
  )
}
