"use client"

import { useMemo, useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import type { Cliente } from "@/lib/db"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  crearPresupuesto,
  actualizarPresupuesto,
} from "@/lib/actions/presupuestos"
import { calcularTotales, type LineaInput } from "@/lib/validators/presupuesto"
import { formatEUR, unidadLabel } from "@/lib/format"

type FormLinea = {
  id?: string
  clientKey: string
  descripcion: string
  cantidad: string
  unidad: "m2" | "h" | "ud" | "ml" | "m3" | "kg"
  precioUnitario: string
  igicLinea: string | null
  anadidaPosteriormente?: boolean
  // Revisión de líneas propuestas por la IA
  origen?: "manual" | "ia"
  revisada?: boolean
  precioSugerido?: boolean
  // Solo en pantalla: el precio venía sugerido al abrir (para ofrecer guardarlo en Precios)
  precioEraSugerido?: boolean
  guardarEnCatalogo?: boolean
}

type Initial = {
  clienteId: string
  fecha: string
  titulo: string
  descripcionObra: string
  igic: string
  condicionesPago: string
  notas: string
  lineas: (Omit<LineaInput, "cantidad" | "precioUnitario" | "igicLinea"> & {
    cantidad: string
    precioUnitario: string
    igicLinea: string | null
    id?: string
    anadidaPosteriormente?: boolean
    origen?: "manual" | "ia"
    revisada?: boolean
    precioSugerido?: boolean
  })[]
}

let keySeq = 0
const nextKey = () => `k${++keySeq}`

export function PresupuestoForm({
  clientes,
  initial,
  modo,
  presupuestoId,
}: {
  clientes: Cliente[]
  initial: Initial
  modo: "crear" | "editar"
  presupuestoId?: string
}) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()

  const [clienteId, setClienteId] = useState(initial.clienteId)
  const [fecha, setFecha] = useState(initial.fecha)
  const [titulo, setTitulo] = useState(initial.titulo)
  const [descripcionObra, setDescripcionObra] = useState(initial.descripcionObra)
  const [igic, setIgic] = useState(initial.igic)
  const [condicionesPago, setCondicionesPago] = useState(initial.condicionesPago)
  const [notas, setNotas] = useState(initial.notas)
  const [lineas, setLineas] = useState<FormLinea[]>(() =>
    initial.lineas.map((l) => ({
      ...l,
      clientKey: nextKey(),
      precioEraSugerido: l.precioSugerido === true,
    }))
  )
  const pendientesIa = lineas.filter((l) => l.origen === "ia" && !l.revisada).length

  // Base UI solo traduce valor → etiqueta si conoce la lista de items; sin esto,
  // el disparador muestra el UUID del cliente mientras el desplegable no se ha abierto.
  const clienteItems = useMemo(
    () => clientes.map((c) => ({ value: c.id, label: c.nombre })),
    [clientes]
  )

  const totales = useMemo(() => {
    try {
      return calcularTotales({
        igic: igic || "0",
        lineas: lineas.map((l) => ({
          cantidad: l.cantidad || "0",
          precioUnitario: l.precioUnitario || "0",
          igicLinea: l.igicLinea,
        })),
      })
    } catch {
      return { subtotal: 0, impuesto: 0, total: 0 }
    }
  }, [lineas, igic])

  function updateLinea(key: string, patch: Partial<FormLinea>) {
    setLineas((prev) => prev.map((l) => (l.clientKey === key ? { ...l, ...patch } : l)))
  }
  function addLinea() {
    setLineas((prev) => [
      ...prev,
      {
        clientKey: nextKey(),
        descripcion: "",
        cantidad: "1",
        unidad: "ud",
        precioUnitario: "0",
        igicLinea: null,
      },
    ])
  }
  function removeLinea(key: string) {
    setLineas((prev) => (prev.length === 1 ? prev : prev.filter((l) => l.clientKey !== key)))
  }

  function submit() {
    const payload = {
      clienteId,
      fecha,
      titulo,
      descripcionObra,
      igic,
      condicionesPago,
      notas,
      lineas: lineas.map((l) => ({
        id: l.id,
        descripcion: l.descripcion,
        cantidad: l.cantidad,
        unidad: l.unidad,
        precioUnitario: l.precioUnitario,
        igicLinea: l.igicLinea,
        revisada: l.revisada,
        precioSugerido: l.precioSugerido,
        guardarEnCatalogo: l.guardarEnCatalogo,
      })),
    }

    startTransition(async () => {
      const res =
        modo === "crear"
          ? await crearPresupuesto(payload)
          : await actualizarPresupuesto(presupuestoId!, payload)
      if (res.ok) {
        toast.success(modo === "crear" ? "Presupuesto creado" : "Cambios guardados")
        router.push(`/presupuestos/${res.id}`)
      } else {
        toast.error(res.error)
      }
    })
  }

  return (
    <div className="grid gap-6">
      <div className="grid gap-4 md:grid-cols-2">
        <div className="grid gap-2">
          <Label htmlFor="cliente">Cliente *</Label>
          <Select
            value={clienteId}
            onValueChange={(v) => setClienteId(v ?? "")}
            items={clienteItems}
          >
            <SelectTrigger id="cliente">
              <SelectValue placeholder="Selecciona cliente" />
            </SelectTrigger>
            <SelectContent>
              {clientes.map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  {c.nombre}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="grid gap-2">
          <Label htmlFor="fecha">Fecha *</Label>
          <Input
            id="fecha"
            type="date"
            value={fecha}
            onChange={(e) => setFecha(e.target.value)}
          />
        </div>
        <div className="grid gap-2 md:col-span-2">
          <Label htmlFor="titulo">Título</Label>
          <Input
            id="titulo"
            value={titulo}
            onChange={(e) => setTitulo(e.target.value)}
            placeholder="Ej: Reforma cocina C/ Ejemplo 12"
          />
        </div>
        <div className="grid gap-2 md:col-span-2">
          <Label htmlFor="descripcionObra">Descripción de la obra</Label>
          <Textarea
            id="descripcionObra"
            rows={2}
            value={descripcionObra}
            onChange={(e) => setDescripcionObra(e.target.value)}
          />
        </div>
      </div>

      <div className="grid gap-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-medium">Líneas</h2>
          <Button type="button" variant="outline" size="sm" onClick={addLinea}>
            Añadir línea
          </Button>
        </div>
        {pendientesIa > 0 && (
          <div
            role="status"
            className="rounded-lg border-2 border-amber-500/60 bg-amber-50 dark:bg-amber-950/30 px-4 py-3 text-amber-900 dark:text-amber-200"
          >
            <p className="font-medium">
              {pendientesIa === 1
                ? "Queda 1 línea propuesta por la IA sin revisar."
                : `Quedan ${pendientesIa} líneas propuestas por la IA sin revisar.`}
            </p>
            <p className="text-sm mt-0.5">
              Comprueba cada una (cantidad y precio) y pulsa «Correcta». Hasta entonces no se puede
              enviar ni descargar el PDF.
            </p>
          </div>
        )}
        <div className="grid gap-3">
          {lineas.map((l) => (
            <LineaRow
              key={l.clientKey}
              linea={l}
              onChange={(patch) => updateLinea(l.clientKey, patch)}
              onRemove={() => removeLinea(l.clientKey)}
              canRemove={lineas.length > 1}
            />
          ))}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="grid gap-2">
          <Label htmlFor="igic">IGIC por defecto (%) *</Label>
          <Input
            id="igic"
            inputMode="decimal"
            value={igic}
            onChange={(e) => setIgic(e.target.value)}
          />
          <p className="text-xs text-muted-foreground">
            Se aplica a las líneas que no tengan IGIC específico.
          </p>
        </div>
        <div className="grid gap-2 rounded-lg border p-4 bg-muted/30">
          <Totales {...totales} />
        </div>
      </div>

      <div className="grid gap-2">
        <Label htmlFor="condicionesPago">Condiciones de pago *</Label>
        <Textarea
          id="condicionesPago"
          rows={3}
          value={condicionesPago}
          onChange={(e) => setCondicionesPago(e.target.value)}
        />
      </div>

      <div className="grid gap-2">
        <Label htmlFor="notas">Notas internas</Label>
        <Textarea id="notas" rows={2} value={notas} onChange={(e) => setNotas(e.target.value)} />
      </div>

      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" onClick={() => router.back()} disabled={pending}>
          Cancelar
        </Button>
        <Button type="button" onClick={submit} disabled={pending}>
          {pending ? "Guardando…" : modo === "crear" ? "Crear presupuesto" : "Guardar cambios"}
        </Button>
      </div>
    </div>
  )
}

function LineaRow({
  linea,
  onChange,
  onRemove,
  canRemove,
}: {
  linea: FormLinea
  onChange: (patch: Partial<FormLinea>) => void
  onRemove: () => void
  canRemove: boolean
}) {
  const esIa = linea.origen === "ia"
  const pendiente = esIa && !linea.revisada
  return (
    <div
      className={
        "grid gap-3 rounded-lg p-3 md:grid-cols-[minmax(0,3fr)_repeat(4,minmax(0,1fr))_auto] md:items-end " +
        (pendiente ? "border-2 border-amber-500 bg-amber-50/60 dark:bg-amber-950/20" : "border")
      }
    >
      {esIa && (
        <div className="md:col-span-6 flex items-center justify-between gap-3 flex-wrap">
          <span
            className={
              "text-xs font-semibold uppercase tracking-wide " +
              (pendiente ? "text-amber-800 dark:text-amber-300" : "text-muted-foreground")
            }
          >
            {pendiente ? "Propuesta por la IA · revisar" : "Propuesta por la IA · revisada"}
          </span>
          {pendiente && (
            <Button type="button" size="sm" onClick={() => onChange({ revisada: true })}>
              ✓ Correcta
            </Button>
          )}
        </div>
      )}
      <div className="grid gap-1.5">
        <Label className="text-xs">Descripción</Label>
        <Input
          value={linea.descripcion}
          onChange={(e) => onChange({ descripcion: e.target.value })}
          placeholder="Ej: Alicatado baño"
        />
      </div>
      <div className="grid gap-1.5">
        <Label className="text-xs">Cantidad</Label>
        <Input
          inputMode="decimal"
          value={linea.cantidad}
          onChange={(e) => onChange({ cantidad: e.target.value })}
        />
      </div>
      <div className="grid gap-1.5">
        <Label className="text-xs">Unidad</Label>
        <Select value={linea.unidad} onValueChange={(v) => onChange({ unidad: v as FormLinea["unidad"] })}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {(["ud", "m2", "h", "ml", "m3", "kg"] as const).map((u) => (
              <SelectItem key={u} value={u}>
                {unidadLabel(u)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="grid gap-1.5">
        <Label className="text-xs">Precio unit. (€)</Label>
        <Input
          inputMode="decimal"
          value={linea.precioUnitario}
          aria-describedby={linea.precioSugerido ? `${linea.clientKey}-sugerido` : undefined}
          className={linea.precioSugerido ? "border-2 border-dashed border-amber-500 bg-amber-100/60 dark:bg-amber-900/30" : ""}
          // Al escribir un precio, ese precio pasa a ser del usuario.
          onChange={(e) => onChange({ precioUnitario: e.target.value, precioSugerido: false })}
        />
      </div>
      <div className="grid gap-1.5">
        <Label className="text-xs">IGIC % (opcional)</Label>
        <Input
          inputMode="decimal"
          value={linea.igicLinea ?? ""}
          placeholder="—"
          onChange={(e) => onChange({ igicLinea: e.target.value === "" ? null : e.target.value })}
        />
      </div>
      <div className="flex md:justify-end">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onRemove}
          disabled={!canRemove}
          className="text-destructive"
        >
          Quitar
        </Button>
      </div>
      {linea.precioSugerido && (
        <p
          id={`${linea.clientKey}-sugerido`}
          className="md:col-span-6 text-sm text-amber-800 dark:text-amber-300"
        >
          {Number(linea.precioUnitario) > 0
            ? "Precio sugerido por la IA, no es tuyo. Escribe tu precio o déjalo si te vale."
            : "Sin precio: no está en tus Precios. Escribe el tuyo."}
        </p>
      )}
      {esIa && linea.precioEraSugerido && !linea.precioSugerido && (
        <label className="md:col-span-6 flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            className="size-4"
            checked={linea.guardarEnCatalogo ?? false}
            onChange={(e) => onChange({ guardarEnCatalogo: e.target.checked })}
          />
          Guardar este precio en mis Precios para la próxima vez
        </label>
      )}
      {linea.anadidaPosteriormente && (
        <div className="md:col-span-6 text-xs text-amber-700 dark:text-amber-400">
          Añadida posteriormente
        </div>
      )}
    </div>
  )
}

function Totales({ subtotal, impuesto, total }: { subtotal: number; impuesto: number; total: number }) {
  return (
    <div className="grid gap-1 text-sm">
      <Row label="Subtotal" value={subtotal} />
      <Row label="IGIC" value={impuesto} />
      <div className="border-t pt-1 mt-1">
        <Row label="Total" value={total} strong />
      </div>
    </div>
  )
}

function Row({ label, value, strong }: { label: string; value: number; strong?: boolean }) {
  return (
    <div className={"flex justify-between " + (strong ? "font-semibold text-base" : "")}>
      <span className="text-muted-foreground">{label}</span>
      <span>{formatEUR(value)}</span>
    </div>
  )
}
