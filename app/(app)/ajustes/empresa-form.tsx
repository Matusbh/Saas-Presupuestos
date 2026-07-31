"use client"

import { useActionState, useEffect } from "react"
import { toast } from "sonner"
import type { Company } from "@/lib/db"
import { updateCompany } from "@/lib/actions/ajustes"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

type Result =
  | { ok: true }
  | { ok: false; error: string; issues?: Record<string, string[]> }
  | null

export function EmpresaForm({ company }: { company: Company | undefined }) {
  const [state, action, pending] = useActionState<Result, FormData>(
    updateCompany as (prev: Result, fd: FormData) => Promise<Result>,
    null
  )

  useEffect(() => {
    if (state?.ok) toast.success("Datos de empresa guardados")
    else if (state && !state.ok) toast.error(state.error)
  }, [state])

  const err = (k: string) => state && !state.ok ? state.issues?.[k]?.[0] : undefined

  return (
    <form action={action} className="grid gap-4">
      <Field label="Nombre *" name="nombre" defaultValue={company?.nombre ?? ""} error={err("nombre")} required />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="CIF" name="cif" defaultValue={company?.cif ?? ""} error={err("cif")} />
        <Field label="Teléfono" name="telefono" defaultValue={company?.telefono ?? ""} error={err("telefono")} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Email" name="email" type="email" defaultValue={company?.email ?? ""} error={err("email")} />
        <Field label="IBAN" name="iban" defaultValue={company?.iban ?? ""} error={err("iban")} />
      </div>
      <Field label="Dirección" name="direccion" defaultValue={company?.direccion ?? ""} error={err("direccion")} />
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="CP" name="codigoPostal" defaultValue={company?.codigoPostal ?? ""} error={err("codigoPostal")} />
        <Field label="Ciudad" name="ciudad" defaultValue={company?.ciudad ?? ""} error={err("ciudad")} />
        <Field label="Provincia" name="provincia" defaultValue={company?.provincia ?? ""} error={err("provincia")} />
      </div>
      <div className="flex justify-end">
        <Button type="submit" disabled={pending}>
          {pending ? "Guardando…" : "Guardar empresa"}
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
