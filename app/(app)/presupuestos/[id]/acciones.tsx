"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  cambiarEstadoPresupuesto,
  borrarPresupuesto,
} from "@/lib/actions/presupuestos"
import { estadoLabel } from "@/lib/format"

const estados = ["borrador", "enviado", "aceptado", "rechazado"] as const

export function PresupuestoAcciones({ id, estado }: { id: string; estado: string }) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [confirmDel, setConfirmDel] = useState(false)

  function onEstadoChange(v: string | null) {
    if (!v || v === estado) return
    startTransition(async () => {
      const res = await cambiarEstadoPresupuesto(id, v)
      if (res.ok) toast.success(`Estado: ${estadoLabel(v)}`)
      else toast.error(res.error)
    })
  }

  function onDelete() {
    startTransition(async () => {
      const res = await borrarPresupuesto(id)
      if (res.ok) {
        toast.success("Presupuesto eliminado")
        router.push("/presupuestos")
      } else {
        toast.error(res.error)
      }
    })
  }

  return (
    <>
      <Select value={estado} onValueChange={onEstadoChange}>
        <SelectTrigger className="w-40" disabled={pending}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {estados.map((e) => (
            <SelectItem key={e} value={e}>
              {estadoLabel(e)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Button variant="destructive" onClick={() => setConfirmDel(true)}>
        Borrar
      </Button>

      <Dialog open={confirmDel} onOpenChange={setConfirmDel}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Borrar presupuesto</DialogTitle>
            <DialogDescription>
              Esta acción no se puede deshacer.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setConfirmDel(false)} disabled={pending}>
              Cancelar
            </Button>
            <Button variant="destructive" onClick={onDelete} disabled={pending}>
              {pending ? "Borrando…" : "Borrar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
