"use client"

import { useState, useTransition } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { actualizarPartida, borrarPartida, crearPartida } from "@/lib/actions/catalogo"
import { unidadLabel } from "@/lib/format"

const UNIDADES = ["ud", "m2", "ml", "m3", "h", "kg"] as const
type Unidad = (typeof UNIDADES)[number]
// `items` permite que el desplegable muestre "m²" y no el valor interno "m2".
const unidadItems = UNIDADES.map((u) => ({ value: u, label: unidadLabel(u) }))

type Partida = { id: string; concepto: string; unidad: Unidad; precio: string | null }

export function PreciosView({ partidas }: { partidas: Partida[] }) {
  const sinPrecio = partidas.filter((p) => p.precio == null).length
  return (
    <div className="grid gap-4">
      <NuevaPartida />
      {sinPrecio > 0 && (
        <p className="rounded-lg border border-amber-500/40 bg-amber-50 dark:bg-amber-950/30 px-4 py-3 text-sm text-amber-800 dark:text-amber-300">
          {sinPrecio === 1 ? "1 partida no tiene" : `${sinPrecio} partidas no tienen`} precio.
          En los presupuestos rápidos saldrán con un precio sugerido que tendrás que revisar.
        </p>
      )}
      {partidas.length === 0 ? (
        <div className="border rounded-lg p-8 text-center text-muted-foreground">
          Aún no hay partidas. Añade la primera arriba (ej: &quot;Alicatado de paredes&quot;, m², 28).
        </div>
      ) : (
        <div className="grid gap-2">
          {partidas.map((p) => (
            <FilaPartida key={p.id} partida={p} />
          ))}
        </div>
      )}
    </div>
  )
}

function NuevaPartida() {
  const [concepto, setConcepto] = useState("")
  const [unidad, setUnidad] = useState<Unidad>("ud")
  const [precio, setPrecio] = useState("")
  const [pending, startTransition] = useTransition()

  function guardar() {
    startTransition(async () => {
      const res = await crearPartida({ concepto, unidad, precio })
      if (res.ok) {
        toast.success("Partida añadida")
        setConcepto("")
        setPrecio("")
        setUnidad("ud")
      } else {
        toast.error(res.error)
      }
    })
  }

  return (
    <div className="rounded-lg border bg-card p-4 grid gap-3 md:grid-cols-[minmax(0,3fr)_minmax(0,1fr)_minmax(0,1fr)_auto] md:items-end">
      <Campo label="Nueva partida">
        <Input
          className="h-10 text-base"
          value={concepto}
          onChange={(e) => setConcepto(e.target.value)}
          placeholder="Ej: Cambiar plato de ducha"
        />
      </Campo>
      <Campo label="Unidad">
        <SelectorUnidad value={unidad} onChange={setUnidad} />
      </Campo>
      <Campo label="Precio (€)">
        <Input
          className="h-10 text-base"
          inputMode="decimal"
          value={precio}
          onChange={(e) => setPrecio(e.target.value)}
          placeholder="Vacío = sin precio"
        />
      </Campo>
      <Button size="lg" onClick={guardar} disabled={pending || concepto.trim() === ""}>
        {pending ? "Añadiendo…" : "Añadir"}
      </Button>
    </div>
  )
}

function FilaPartida({ partida }: { partida: Partida }) {
  const [concepto, setConcepto] = useState(partida.concepto)
  const [unidad, setUnidad] = useState<Unidad>(partida.unidad)
  const [precio, setPrecio] = useState(partida.precio ?? "")
  const [pending, startTransition] = useTransition()

  const cambiada =
    concepto !== partida.concepto || unidad !== partida.unidad || precio !== (partida.precio ?? "")

  function guardar() {
    startTransition(async () => {
      const res = await actualizarPartida(partida.id, { concepto, unidad, precio })
      if (res.ok) toast.success("Precio guardado")
      else toast.error(res.error)
    })
  }

  function borrar() {
    if (!confirm(`¿Borrar "${partida.concepto}" del catálogo?`)) return
    startTransition(async () => {
      const res = await borrarPartida(partida.id)
      if (res.ok) toast.success("Partida borrada")
      else toast.error(res.error)
    })
  }

  return (
    <div
      className={
        "rounded-lg border p-3 grid gap-3 md:grid-cols-[minmax(0,3fr)_minmax(0,1fr)_minmax(0,1fr)_auto] md:items-center " +
        (cambiada ? "border-primary/50 bg-primary/5" : "")
      }
    >
      <Input
        aria-label="Concepto"
        className="h-10 text-base"
        value={concepto}
        onChange={(e) => setConcepto(e.target.value)}
      />
      <SelectorUnidad value={unidad} onChange={setUnidad} />
      <Input
        aria-label="Precio (€)"
        className={"h-10 text-base " + (precio === "" ? "border-amber-500" : "")}
        inputMode="decimal"
        value={precio}
        onChange={(e) => setPrecio(e.target.value)}
        placeholder="Sin precio"
      />
      <div className="flex gap-2 md:justify-end">
        <Button onClick={guardar} disabled={!cambiada || pending}>
          {pending ? "Guardando…" : "Guardar"}
        </Button>
        <Button variant="ghost" className="text-destructive" onClick={borrar} disabled={pending}>
          Borrar
        </Button>
      </div>
    </div>
  )
}

function SelectorUnidad({ value, onChange }: { value: Unidad; onChange: (u: Unidad) => void }) {
  return (
    <Select value={value} onValueChange={(v) => v && onChange(v as Unidad)} items={unidadItems}>
      <SelectTrigger className="w-full text-base data-[size=default]:h-10" aria-label="Unidad">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {unidadItems.map((u) => (
          <SelectItem key={u.value} value={u.value}>
            {u.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

function Campo({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="grid gap-1.5 text-sm font-medium">
      {label}
      {children}
    </label>
  )
}
