"use client"

import { useActionState, useEffect } from "react"
import { toast } from "sonner"
import type { Cliente } from "@/lib/db"
import { crearCliente, actualizarCliente } from "@/lib/actions/clientes"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"

type Result =
  | { ok: true; id?: string }
  | { ok: false; error: string; issues?: Record<string, string[]> }
  | null

const initial: Result = null

export function ClienteForm({
  cliente,
  onDone,
}: {
  cliente: Cliente | null
  onDone: () => void
}) {
  const action = cliente
    ? actualizarCliente.bind(null, cliente.id)
    : crearCliente

  const [state, formAction, pending] = useActionState<Result, FormData>(
    action as (prev: Result, fd: FormData) => Promise<Result>,
    initial
  )

  useEffect(() => {
    if (state?.ok) {
      toast.success(cliente ? "Cliente actualizado" : "Cliente creado")
      onDone()
    } else if (state && !state.ok) {
      toast.error(state.error)
    }
  }, [state, cliente, onDone])

  const err = (k: string) => state && !state.ok ? state.issues?.[k]?.[0] : undefined

  return (
    <form action={formAction} className="flex flex-col min-h-0 gap-0">
      {/* Campos — área scrollable */}
      <div className="overflow-y-auto flex-1 grid gap-4 px-1 pb-2">
        <Field label="Nombre *" name="nombre" defaultValue={cliente?.nombre ?? ""} error={err("nombre")} required />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="CIF / NIF" name="cif" defaultValue={cliente?.cif ?? ""} error={err("cif")} />
          <Field label="Teléfono" name="telefono" defaultValue={cliente?.telefono ?? ""} error={err("telefono")} />
        </div>
        <Field label="Email" name="email" type="email" defaultValue={cliente?.email ?? ""} error={err("email")} />
        <Field label="Dirección" name="direccion" defaultValue={cliente?.direccion ?? ""} error={err("direccion")} />
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Código postal" name="codigoPostal" defaultValue={cliente?.codigoPostal ?? ""} error={err("codigoPostal")} />
          <Field label="Ciudad" name="ciudad" defaultValue={cliente?.ciudad ?? ""} error={err("ciudad")} />
          <Field label="Provincia" name="provincia" defaultValue={cliente?.provincia ?? ""} error={err("provincia")} />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="notas">Notas</Label>
          <Textarea id="notas" name="notas" rows={3} defaultValue={cliente?.notas ?? ""} />
          {err("notas") && <p className="text-xs text-destructive">{err("notas")}</p>}
        </div>
      </div>

      {/* Botones — siempre visibles */}
      <div className="flex justify-end gap-2 pt-3 border-t shrink-0">
        <Button type="button" variant="ghost" onClick={onDone} disabled={pending}>
          Cancelar
        </Button>
        <Button type="submit" disabled={pending}>
          {pending ? "Guardando…" : cliente ? "Guardar cambios" : "Crear cliente"}
        </Button>
      </div>
    </form>
  )
}

function Field({
  label,
  name,
  defaultValue,
  type = "text",
  required,
  error,
}: {
  label: string
  name: string
  defaultValue?: string
  type?: string
  required?: boolean
  error?: string
}) {
  return (
    <div className="grid gap-2">
      <Label htmlFor={name}>{label}</Label>
      <Input id={name} name={name} type={type} defaultValue={defaultValue} required={required} />
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  )
}
