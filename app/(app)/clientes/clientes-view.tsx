"use client"

import { useState, useTransition } from "react"
import { toast } from "sonner"
import type { Cliente } from "@/lib/db"
import { Button } from "@/components/ui/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog"
import { ClienteForm } from "./cliente-form"
import { borrarCliente } from "@/lib/actions/clientes"

export function ClientesView({ clientes }: { clientes: Cliente[] }) {
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<Cliente | null>(null)
  const [deleting, setDeleting] = useState<Cliente | null>(null)
  const [pending, startTransition] = useTransition()

  function onEdit(c: Cliente) {
    setEditing(c)
    setOpen(true)
  }
  function onNew() {
    setEditing(null)
    setOpen(true)
  }
  function onDelete() {
    if (!deleting) return
    startTransition(async () => {
      const res = await borrarCliente(deleting.id)
      if (res.ok) {
        toast.success("Cliente eliminado")
        setDeleting(null)
      } else {
        toast.error(res.error)
      }
    })
  }

  return (
    <div className="grid gap-4">
      <div className="flex justify-end">
        <Button onClick={onNew}>Nuevo cliente</Button>
      </div>

      {clientes.length === 0 ? (
        <div className="border rounded-lg p-8 text-center text-muted-foreground">
          Aún no hay clientes. Crea el primero.
        </div>
      ) : (
        <div className="border rounded-lg overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nombre</TableHead>
                <TableHead className="hidden md:table-cell">CIF</TableHead>
                <TableHead className="hidden md:table-cell">Ciudad</TableHead>
                <TableHead className="hidden sm:table-cell">Teléfono</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {clientes.map((c) => (
                <TableRow key={c.id}>
                  <TableCell className="font-medium">
                    <div>{c.nombre}</div>
                    <div className="text-xs text-muted-foreground md:hidden">
                      {[c.ciudad, c.telefono].filter(Boolean).join(" · ")}
                    </div>
                  </TableCell>
                  <TableCell className="hidden md:table-cell text-muted-foreground">
                    {c.cif ?? "—"}
                  </TableCell>
                  <TableCell className="hidden md:table-cell text-muted-foreground">
                    {c.ciudad ?? "—"}
                  </TableCell>
                  <TableCell className="hidden sm:table-cell text-muted-foreground">
                    {c.telefono ?? "—"}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <Button size="sm" variant="ghost" onClick={() => onEdit(c)}>
                        Editar
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => setDeleting(c)}
                      >
                        Borrar
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl flex flex-col max-h-[90dvh]">
          <DialogHeader>
            <DialogTitle>{editing ? "Editar cliente" : "Nuevo cliente"}</DialogTitle>
            <DialogDescription>
              Datos que se mostrarán en presupuestos y facturas.
            </DialogDescription>
          </DialogHeader>
          <ClienteForm
            key={editing?.id ?? "new"}
            cliente={editing}
            onDone={() => setOpen(false)}
          />
        </DialogContent>
      </Dialog>

      <Dialog open={!!deleting} onOpenChange={(o) => !o && setDeleting(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Borrar cliente</DialogTitle>
            <DialogDescription>
              Vas a borrar &ldquo;{deleting?.nombre}&rdquo;. Los presupuestos asociados
              impedirán el borrado.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setDeleting(null)} disabled={pending}>
              Cancelar
            </Button>
            <Button variant="destructive" onClick={onDelete} disabled={pending}>
              {pending ? "Borrando…" : "Borrar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
