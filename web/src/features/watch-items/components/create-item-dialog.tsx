import { IconPlus } from "@tabler/icons-react"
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
import type { CreateWatchItemPayload } from "@/lib/api"

import { useCreateWatchItem } from "../hooks/use-watch-items"
import type { WatchItemFormData } from "./watch-item-form"
import { WatchItemForm } from "./watch-item-form"

export function CreateItemDialog() {
  const [open, setOpen] = useState(false)
  const createMutation = useCreateWatchItem()

  const handleSubmit = (data: WatchItemFormData) => {
    const payload: CreateWatchItemPayload = {
      url: data.url,
      type: data.type,
      threshold:
        data.thresholdMode === "below"
          ? { mode: "below", value: data.thresholdValue!, currency: "RUB" }
          : data.thresholdMode === "change_pct"
            ? { mode: "change_pct", percent: data.thresholdPercent! }
            : { mode: "in_stock" },
      check_every_minutes: data.checkIntervalMin,
      save_snapshots: data.saveSnapshots,
    }

    createMutation.mutate(payload, {
      onSuccess: () => {
        setOpen(false)
      },
    })
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <IconPlus className="size-4" />
          Добавить товар
        </Button>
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
