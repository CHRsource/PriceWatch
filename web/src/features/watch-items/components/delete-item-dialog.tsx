import { IconTrash } from "@tabler/icons-react"
import { useState } from "react"

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"

import { useDeleteWatchItem } from "../hooks/use-watch-items"

interface DeleteItemDialogProps {
  itemId: string
  itemName?: string
  trigger?: React.ReactNode
}

export function DeleteItemDialog({ itemId, itemName, trigger }: DeleteItemDialogProps) {
  const [open, setOpen] = useState(false)
  const deleteMutation = useDeleteWatchItem()

  const handleDelete = () => {
    deleteMutation.mutate(itemId, {
      onSuccess: () => {
        setOpen(false)
      },
    })
  }

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger asChild>
        {trigger || (
          <Button variant="ghost" size="sm">
            <IconTrash className="size-4 text-destructive" />
            Удалить
          </Button>
        )}
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Удалить наблюдение?</AlertDialogTitle>
          <AlertDialogDescription>
            {itemName ? (
              <>
                Вы действительно хотите удалить наблюдение за <strong>{itemName}</strong>?
              </>
            ) : (
              "Вы действительно хотите удалить это наблюдение?"
            )}
            <br />
            <br />
            Это действие нельзя отменить. Вся история проверок и снимки будут удалены.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={deleteMutation.isPending}>Отмена</AlertDialogCancel>
          <AlertDialogAction
            onClick={handleDelete}
            disabled={deleteMutation.isPending}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            {deleteMutation.isPending ? "Удаление..." : "Удалить"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
