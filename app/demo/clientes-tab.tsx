"use client"

import { useState } from "react"
import { toast } from "sonner"
import { useGuestStore, type GuestCliente } from "@/lib/guest/store"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table"
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription,
} from "@/components/ui/dialog"

const empty: Omit<GuestCliente, "id" | "createdAt" | "updatedAt"> = {
  nombre: "", cif: null, direccion: null, codigoPostal: null,
  ciudad: null, provincia: null, telefono: null, email: null, notas: null,
}

export function ClientesTab() {
  const clientes = useGuestStore((s) => s.clientes)
  const crear = useGuestStore((s) => s.crearCliente)
  const actualizar = useGuestStore((s) => s.actualizarCliente)
  const borrar = useGuestStore((s) => s.borrarCliente)

  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<GuestCliente | null>(null)
  const [confirm, setConfirm] = useState<GuestCliente | null>(null)
  const [draft, setDraft] = useState(empty)

  function openNew() {
    setEditing(null)
    setDraft(empty)
    setOpen(true)
  }
  function openEdit(c: GuestCliente) {
    setEditing(c)
    setDraft({
      nombre: c.nombre, cif: c.cif, direccion: c.direccion, codigoPostal: c.codigoPostal,
      ciudad: c.ciudad, provincia: c.provincia, telefono: c.telefono, email: c.email, notas: c.notas,
    })
    setOpen(true)
  }
  function save() {
    if (!draft.nombre.trim()) return toast.error("Nombre obligatorio")
    if (editing) {
      actualizar(editing.id, draft)
      toast.success("Cliente actualizado")
    } else {
      crear(draft)
      toast.success("Cliente creado")
    }
    setOpen(false)
  }
  function doDelete() {
    if (!confirm) return
    const res = borrar(confirm.id)
    if (res.ok) toast.success("Cliente eliminado")
    else toast.error(res.error!)
    setConfirm(null)
  }

  return (
    <div className="grid gap-3">
      <div className="flex justify-end">
        <Button onClick={openNew}>Nuevo cliente</Button>
      </div>
      {clientes.length === 0 ? (
        <div className="border rounded-lg p-8 text-center text-muted-foreground">
          Sin clientes. Crea el primero.
        </div>
      ) : (
        <div className="border rounded-lg overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nombre</TableHead>
                <TableHead className="hidden md:table-cell">Ciudad</TableHead>
                <TableHead className="hidden sm:table-cell">Teléfono</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {clientes.map((c) => (
                <TableRow key={c.id}>
                  <TableCell className="font-medium">{c.nombre}</TableCell>
                  <TableCell className="hidden md:table-cell text-muted-foreground">{c.ciudad ?? "—"}</TableCell>
                  <TableCell className="hidden sm:table-cell text-muted-foreground">{c.telefono ?? "—"}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <Button size="sm" variant="ghost" onClick={() => openEdit(c)}>Editar</Button>
                      <Button size="sm" variant="destructive" onClick={() => setConfirm(c)}>Borrar</Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editing ? "Editar cliente" : "Nuevo cliente"}</DialogTitle>
            <DialogDescription>Solo se guarda en tu navegador.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-3">
            <F label="Nombre *" v={draft.nombre} on={(v) => setDraft({ ...draft, nombre: v })} />
            <div className="grid gap-3 sm:grid-cols-2">
              <F label="CIF" v={draft.cif ?? ""} on={(v) => setDraft({ ...draft, cif: v || null })} />
              <F label="Teléfono" v={draft.telefono ?? ""} on={(v) => setDraft({ ...draft, telefono: v || null })} />
            </div>
            <F label="Email" v={draft.email ?? ""} on={(v) => setDraft({ ...draft, email: v || null })} type="email" />
            <F label="Dirección" v={draft.direccion ?? ""} on={(v) => setDraft({ ...draft, direccion: v || null })} />
            <div className="grid gap-3 sm:grid-cols-3">
              <F label="CP" v={draft.codigoPostal ?? ""} on={(v) => setDraft({ ...draft, codigoPostal: v || null })} />
              <F label="Ciudad" v={draft.ciudad ?? ""} on={(v) => setDraft({ ...draft, ciudad: v || null })} />
              <F label="Provincia" v={draft.provincia ?? ""} on={(v) => setDraft({ ...draft, provincia: v || null })} />
            </div>
            <div className="grid gap-2">
              <Label>Notas</Label>
              <Textarea rows={2} value={draft.notas ?? ""} onChange={(e) => setDraft({ ...draft, notas: e.target.value || null })} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setOpen(false)}>Cancelar</Button>
            <Button onClick={save}>Guardar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!confirm} onOpenChange={(o) => !o && setConfirm(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Borrar cliente</DialogTitle>
            <DialogDescription>&ldquo;{confirm?.nombre}&rdquo; será eliminado.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setConfirm(null)}>Cancelar</Button>
            <Button variant="destructive" onClick={doDelete}>Borrar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function F({ label, v, on, type = "text" }: { label: string; v: string; on: (v: string) => void; type?: string }) {
  return (
    <div className="grid gap-2">
      <Label>{label}</Label>
      <Input type={type} value={v} onChange={(e) => on(e.target.value)} />
    </div>
  )
}
