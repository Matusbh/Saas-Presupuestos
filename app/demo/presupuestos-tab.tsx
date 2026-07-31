"use client"

import dynamic from "next/dynamic"
import { useMemo, useState } from "react"
import { toast } from "sonner"
import {
  useGuestStore,
  type GuestPresupuesto,
  type Estado,
  type Unidad,
} from "@/lib/guest/store"
import { calcularTotales } from "@/lib/validators/presupuesto"
import { Button, buttonVariants } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table"
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription,
} from "@/components/ui/dialog"
import { estadoBadgeVariant, estadoLabel, formatDate, formatEUR, unidadLabel } from "@/lib/format"
import { cn } from "@/lib/utils"
import { PresupuestoPDF } from "@/app/(app)/presupuestos/[id]/pdf-document"

const PDFDownloadLink = dynamic(
  () => import("@react-pdf/renderer").then((m) => m.PDFDownloadLink),
  { ssr: false, loading: () => <Button disabled>Preparando…</Button> }
)

const estados: Estado[] = ["borrador", "enviado", "aceptado", "rechazado"]
const unidades: Unidad[] = ["ud", "m2", "h", "ml", "m3", "kg"]

type FormLinea = {
  clientKey: string
  id?: string
  descripcion: string
  cantidad: string
  unidad: Unidad
  precioUnitario: string
  igicLinea: string | null
  anadidaPosteriormente?: boolean
}

let seq = 0
const nk = () => `k${++seq}`

const emptyForm = (settings: { igicDefault: string; condicionesPagoDefault: string; precioM2Default: string | null }) => ({
  clienteId: "",
  fecha: new Date().toISOString().slice(0, 10),
  titulo: "",
  descripcionObra: "",
  igic: settings.igicDefault,
  condicionesPago: settings.condicionesPagoDefault,
  notas: "",
  lineas: [
    {
      clientKey: nk(),
      descripcion: "",
      cantidad: "1",
      unidad: "ud" as Unidad,
      precioUnitario: settings.precioM2Default ?? "0",
      igicLinea: null,
    },
  ] as FormLinea[],
})

export function PresupuestosTab() {
  const presupuestos = useGuestStore((s) => s.presupuestos)
  const clientes = useGuestStore((s) => s.clientes)
  const settings = useGuestStore((s) => s.settings)
  const empresa = useGuestStore((s) => s.empresa)
  const crear = useGuestStore((s) => s.crearPresupuesto)
  const actualizar = useGuestStore((s) => s.actualizarPresupuesto)
  const cambiarEstado = useGuestStore((s) => s.cambiarEstado)
  const borrar = useGuestStore((s) => s.borrarPresupuesto)

  const [openForm, setOpenForm] = useState(false)
  const [editing, setEditing] = useState<GuestPresupuesto | null>(null)
  const [viewing, setViewing] = useState<GuestPresupuesto | null>(null)
  const [confirmDel, setConfirmDel] = useState<GuestPresupuesto | null>(null)

  function onNew() {
    if (clientes.length === 0) return toast.error("Crea un cliente primero")
    setEditing(null)
    setOpenForm(true)
  }
  function onEdit(p: GuestPresupuesto) {
    setEditing(p)
    setViewing(null)
    setOpenForm(true)
  }

  return (
    <div className="grid gap-3">
      <div className="flex justify-end">
        <Button onClick={onNew}>Nuevo presupuesto</Button>
      </div>

      {presupuestos.length === 0 ? (
        <div className="border rounded-lg p-8 text-center text-muted-foreground">
          Sin presupuestos.
        </div>
      ) : (
        <div className="border rounded-lg overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Número</TableHead>
                <TableHead>Cliente</TableHead>
                <TableHead className="hidden sm:table-cell">Fecha</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {presupuestos.map((p) => {
                const cliente = clientes.find((c) => c.id === p.clienteId)
                return (
                  <TableRow key={p.id}>
                    <TableCell className="font-mono text-sm">{p.numero}</TableCell>
                    <TableCell className="font-medium">{cliente?.nombre ?? "—"}</TableCell>
                    <TableCell className="hidden sm:table-cell text-muted-foreground">{formatDate(p.fecha)}</TableCell>
                    <TableCell>
                      <Badge variant={estadoBadgeVariant(p.estado)}>{estadoLabel(p.estado)}</Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button size="sm" variant="ghost" onClick={() => setViewing(p)}>Ver</Button>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </div>
      )}

      {openForm && (
        <PresupuestoFormDialog
          open={openForm}
          onOpenChange={setOpenForm}
          editing={editing}
          settings={settings}
          clientes={clientes}
          onSubmit={(payload) => {
            if (editing) {
              actualizar(editing.id, payload)
              toast.success("Cambios guardados")
            } else {
              crear(payload)
              toast.success("Presupuesto creado")
            }
            setOpenForm(false)
          }}
        />
      )}

      {viewing && (
        <PresupuestoViewDialog
          open={!!viewing}
          onOpenChange={(o) => !o && setViewing(null)}
          presupuesto={viewing}
          cliente={clientes.find((c) => c.id === viewing.clienteId)}
          empresa={empresa}
          onEdit={() => onEdit(viewing)}
          onEstado={(e) => cambiarEstado(viewing.id, e)}
          onDelete={() => setConfirmDel(viewing)}
        />
      )}

      <Dialog open={!!confirmDel} onOpenChange={(o) => !o && setConfirmDel(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Borrar presupuesto</DialogTitle>
            <DialogDescription>Acción irreversible en tu navegador.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setConfirmDel(null)}>Cancelar</Button>
            <Button variant="destructive" onClick={() => {
              if (!confirmDel) return
              borrar(confirmDel.id)
              toast.success("Presupuesto eliminado")
              setConfirmDel(null)
              setViewing(null)
            }}>Borrar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function PresupuestoFormDialog({
  open, onOpenChange, editing, settings, clientes, onSubmit,
}: {
  open: boolean
  onOpenChange: (o: boolean) => void
  editing: GuestPresupuesto | null
  settings: { igicDefault: string; condicionesPagoDefault: string; precioM2Default: string | null }
  clientes: { id: string; nombre: string }[]
  onSubmit: (payload: {
    clienteId: string; fecha: string; titulo: string; descripcionObra: string
    igic: string; condicionesPago: string; notas: string
    lineas: (Omit<FormLinea, "clientKey" | "anadidaPosteriormente">)[]
  }) => void
}) {
  const [f, setF] = useState(() => {
    if (editing) {
      return {
        clienteId: editing.clienteId,
        fecha: editing.fecha.slice(0, 10),
        titulo: editing.titulo ?? "",
        descripcionObra: editing.descripcionObra ?? "",
        igic: editing.igic,
        condicionesPago: editing.condicionesPago,
        notas: editing.notas ?? "",
        lineas: editing.lineas.map((l) => ({
          clientKey: nk(),
          id: l.id,
          descripcion: l.descripcion,
          cantidad: l.cantidad,
          unidad: l.unidad,
          precioUnitario: l.precioUnitario,
          igicLinea: l.igicLinea,
          anadidaPosteriormente: l.anadidaPosteriormente,
        })) as FormLinea[],
      }
    }
    return emptyForm(settings)
  })

  const totales = useMemo(
    () =>
      calcularTotales({
        igic: f.igic || "0",
        lineas: f.lineas.map((l) => ({
          cantidad: l.cantidad || "0",
          precioUnitario: l.precioUnitario || "0",
          igicLinea: l.igicLinea,
        })),
      }),
    [f]
  )

  function addLinea() {
    setF((s) => ({
      ...s,
      lineas: [...s.lineas, {
        clientKey: nk(), descripcion: "", cantidad: "1", unidad: "ud",
        precioUnitario: "0", igicLinea: null,
      }],
    }))
  }
  function updateLinea(key: string, patch: Partial<FormLinea>) {
    setF((s) => ({
      ...s,
      lineas: s.lineas.map((l) => (l.clientKey === key ? { ...l, ...patch } : l)),
    }))
  }
  function removeLinea(key: string) {
    setF((s) => ({
      ...s,
      lineas: s.lineas.length === 1 ? s.lineas : s.lineas.filter((l) => l.clientKey !== key),
    }))
  }

  function submit() {
    if (!f.clienteId) return toast.error("Selecciona cliente")
    if (f.lineas.some((l) => !l.descripcion.trim())) return toast.error("Todas las líneas necesitan descripción")
    onSubmit({
      clienteId: f.clienteId, fecha: f.fecha, titulo: f.titulo, descripcionObra: f.descripcionObra,
      igic: f.igic, condicionesPago: f.condicionesPago, notas: f.notas,
      lineas: f.lineas.map(({ clientKey: _k, anadidaPosteriormente: _a, ...rest }) => rest),
    })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-4xl flex flex-col max-h-[90dvh]">
        <DialogHeader className="shrink-0">
          <DialogTitle>{editing ? `Editar ${editing.numero}` : "Nuevo presupuesto"}</DialogTitle>
          <DialogDescription>
            {editing && editing.estado !== "borrador"
              ? "Nuevas líneas se marcarán como añadidas posteriormente."
              : "Rellena los datos y guarda."}
          </DialogDescription>
        </DialogHeader>

        <div className="overflow-y-auto flex-1 grid gap-4 px-1">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label>Cliente *</Label>
              <Select value={f.clienteId} onValueChange={(v) => setF({ ...f, clienteId: v ?? "" })}>
                <SelectTrigger><SelectValue placeholder="Selecciona" /></SelectTrigger>
                <SelectContent>
                  {clientes.map((c) => <SelectItem key={c.id} value={c.id}>{c.nombre}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label>Fecha</Label>
              <Input type="date" value={f.fecha} onChange={(e) => setF({ ...f, fecha: e.target.value })} />
            </div>
            <div className="grid gap-2 sm:col-span-2">
              <Label>Título</Label>
              <Input value={f.titulo} onChange={(e) => setF({ ...f, titulo: e.target.value })} />
            </div>
            <div className="grid gap-2 sm:col-span-2">
              <Label>Descripción de la obra</Label>
              <Textarea rows={2} value={f.descripcionObra} onChange={(e) => setF({ ...f, descripcionObra: e.target.value })} />
            </div>
          </div>

          <div className="grid gap-3">
            <div className="flex items-center justify-between">
              <h3 className="font-medium">Líneas</h3>
              <Button type="button" size="sm" variant="outline" onClick={addLinea}>Añadir</Button>
            </div>
            {f.lineas.map((l) => (
              <div key={l.clientKey} className="grid gap-2 rounded border p-3 md:grid-cols-[3fr_1fr_1fr_1fr_1fr_auto] md:items-end">
                <div className="grid gap-1"><Label className="text-xs">Descripción</Label><Input value={l.descripcion} onChange={(e) => updateLinea(l.clientKey, { descripcion: e.target.value })} /></div>
                <div className="grid gap-1"><Label className="text-xs">Cantidad</Label><Input inputMode="decimal" value={l.cantidad} onChange={(e) => updateLinea(l.clientKey, { cantidad: e.target.value })} /></div>
                <div className="grid gap-1">
                  <Label className="text-xs">Ud</Label>
                  <Select value={l.unidad} onValueChange={(v) => updateLinea(l.clientKey, { unidad: (v as Unidad) ?? "ud" })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{unidades.map((u) => <SelectItem key={u} value={u}>{unidadLabel(u)}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="grid gap-1"><Label className="text-xs">Precio €</Label><Input inputMode="decimal" value={l.precioUnitario} onChange={(e) => updateLinea(l.clientKey, { precioUnitario: e.target.value })} /></div>
                <div className="grid gap-1"><Label className="text-xs">IGIC %</Label><Input inputMode="decimal" placeholder="—" value={l.igicLinea ?? ""} onChange={(e) => updateLinea(l.clientKey, { igicLinea: e.target.value === "" ? null : e.target.value })} /></div>
                <Button type="button" variant="ghost" size="sm" onClick={() => removeLinea(l.clientKey)} disabled={f.lineas.length === 1} className="text-destructive">Quitar</Button>
                {l.anadidaPosteriormente && (
                  <div className="md:col-span-6 text-xs text-amber-700 dark:text-amber-400">Añadida posteriormente</div>
                )}
              </div>
            ))}
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="grid gap-2">
              <Label>IGIC por defecto (%)</Label>
              <Input inputMode="decimal" value={f.igic} onChange={(e) => setF({ ...f, igic: e.target.value })} />
            </div>
            <div className="rounded border p-4 bg-muted/30 grid gap-1 text-sm">
              <div className="flex justify-between"><span className="text-muted-foreground">Subtotal</span><span>{formatEUR(totales.subtotal)}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">IGIC</span><span>{formatEUR(totales.impuesto)}</span></div>
              <div className="border-t pt-1 flex justify-between font-semibold"><span>Total</span><span>{formatEUR(totales.total)}</span></div>
            </div>
          </div>

          <div className="grid gap-2">
            <Label>Condiciones de pago</Label>
            <Textarea rows={3} value={f.condicionesPago} onChange={(e) => setF({ ...f, condicionesPago: e.target.value })} />
          </div>
          <div className="grid gap-2">
            <Label>Notas</Label>
            <Textarea rows={2} value={f.notas} onChange={(e) => setF({ ...f, notas: e.target.value })} />
          </div>
        </div>

        <DialogFooter className="shrink-0 border-t pt-3">
          <Button variant="ghost" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button onClick={submit}>{editing ? "Guardar cambios" : "Crear"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function PresupuestoViewDialog({
  open, onOpenChange, presupuesto: p, cliente, empresa, onEdit, onEstado, onDelete,
}: {
  open: boolean
  onOpenChange: (o: boolean) => void
  presupuesto: GuestPresupuesto
  cliente: ReturnType<typeof useGuestStore.getState>["clientes"][number] | undefined
  empresa: ReturnType<typeof useGuestStore.getState>["empresa"]
  onEdit: () => void
  onEstado: (e: Estado) => void
  onDelete: () => void
}) {
  const totales = calcularTotales({
    igic: p.igic,
    lineas: p.lineas.map((l) => ({ cantidad: l.cantidad, precioUnitario: l.precioUnitario, igicLinea: l.igicLinea })),
  })
  const normales = p.lineas.filter((l) => !l.anadidaPosteriormente)
  const anadidas = p.lineas.filter((l) => l.anadidaPosteriormente)

  const pdfData = {
    numero: p.numero,
    fecha: p.fecha,
    titulo: p.titulo,
    descripcionObra: p.descripcionObra,
    igic: p.igic,
    condicionesPago: p.condicionesPago,
    empresa,
    cliente: cliente ?? {
      nombre: "—", cif: null, direccion: null, codigoPostal: null,
      ciudad: null, provincia: null, telefono: null, email: null,
    },
    lineas: p.lineas.map((l) => ({
      descripcion: l.descripcion, cantidad: l.cantidad, unidad: l.unidad,
      precioUnitario: l.precioUnitario, igicLinea: l.igicLinea,
      anadidaPosteriormente: l.anadidaPosteriormente, fechaAnadida: l.fechaAnadida,
    })),
    totales,
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-4xl flex flex-col max-h-[90dvh]">
        <DialogHeader className="shrink-0">
          <div className="flex items-center gap-3 flex-wrap">
            <DialogTitle>Presupuesto {p.numero}</DialogTitle>
            <Badge variant={estadoBadgeVariant(p.estado)}>{estadoLabel(p.estado)}</Badge>
          </div>
          <DialogDescription>{p.titulo ?? "Sin título"} · {formatDate(p.fecha)}</DialogDescription>
        </DialogHeader>

        <div className="overflow-y-auto flex-1 grid gap-4 px-1">
          <div className="flex gap-2 flex-wrap">
            <Button variant="outline" onClick={onEdit}>Editar</Button>
            <Select value={p.estado} onValueChange={(v) => onEstado((v as Estado) ?? "borrador")}>
              <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
              <SelectContent>{estados.map((e) => <SelectItem key={e} value={e}>{estadoLabel(e)}</SelectItem>)}</SelectContent>
            </Select>
            <PDFDownloadLink document={<PresupuestoPDF data={pdfData} />} fileName={`presupuesto-${p.numero}.pdf`}>
              {({ loading }) => (
                <span className={cn(buttonVariants({ variant: "default" }))}>
                  {loading ? "Generando…" : "Descargar PDF"}
                </span>
              )}
            </PDFDownloadLink>
            <Button variant="destructive" onClick={onDelete}>Borrar</Button>
          </div>

          <div className="grid sm:grid-cols-2 gap-4 rounded border p-4 bg-muted/20 text-sm">
            <div>
              <p className="text-xs uppercase text-muted-foreground">De</p>
              <p className="font-semibold">{empresa.nombre}</p>
              {empresa.telefono && <p className="text-muted-foreground">Tel: {empresa.telefono}</p>}
              {empresa.email && <p className="text-muted-foreground">{empresa.email}</p>}
            </div>
            <div>
              <p className="text-xs uppercase text-muted-foreground">Para</p>
              <p className="font-semibold">{cliente?.nombre ?? "—"}</p>
              {cliente?.telefono && <p className="text-muted-foreground">Tel: {cliente.telefono}</p>}
              {cliente?.email && <p className="text-muted-foreground">{cliente.email}</p>}
            </div>
          </div>

          <TablaMini titulo="Líneas" lineas={normales} />
          {anadidas.length > 0 && <TablaMini titulo="Añadidos posteriormente" lineas={anadidas} destacado />}

          <div className="rounded border p-4 text-sm bg-muted/30">
            <div className="flex justify-between py-1"><span className="text-muted-foreground">Subtotal</span><span>{formatEUR(totales.subtotal)}</span></div>
            <div className="flex justify-between py-1"><span className="text-muted-foreground">IGIC ({p.igic}%)</span><span>{formatEUR(totales.impuesto)}</span></div>
            <div className="border-t mt-1 pt-2 flex justify-between font-semibold"><span>Total</span><span>{formatEUR(totales.total)}</span></div>
          </div>

          <div className="rounded border p-4 bg-muted/20 text-sm">
            <p className="text-xs uppercase text-muted-foreground mb-1">Condiciones de pago</p>
            <p className="whitespace-pre-wrap">{p.condicionesPago}</p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

function TablaMini({
  titulo, lineas, destacado,
}: {
  titulo: string
  lineas: { id: string; descripcion: string; cantidad: string; unidad: string; precioUnitario: string; fechaAnadida: string | null }[]
  destacado?: boolean
}) {
  return (
    <div>
      <h3 className={"font-medium mb-2 " + (destacado ? "text-amber-700 dark:text-amber-400" : "")}>{titulo}</h3>
      <div className={"border rounded overflow-x-auto " + (destacado ? "border-amber-500/40" : "")}>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Descripción</TableHead>
              <TableHead className="text-right">Cant.</TableHead>
              <TableHead>Ud</TableHead>
              <TableHead className="text-right">Precio</TableHead>
              <TableHead className="text-right">Importe</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {lineas.map((l) => (
              <TableRow key={l.id}>
                <TableCell>
                  {l.descripcion}
                  {destacado && l.fechaAnadida && (
                    <div className="text-xs text-muted-foreground">{formatDate(l.fechaAnadida)}</div>
                  )}
                </TableCell>
                <TableCell className="text-right">{l.cantidad}</TableCell>
                <TableCell>{unidadLabel(l.unidad)}</TableCell>
                <TableCell className="text-right">{formatEUR(l.precioUnitario)}</TableCell>
                <TableCell className="text-right font-medium">{formatEUR(Number(l.cantidad) * Number(l.precioUnitario))}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
