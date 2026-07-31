"use client"

import { useActionState, useEffect } from "react"
import { toast } from "sonner"
import type { Settings } from "@/lib/db"
import { updateSettings } from "@/lib/actions/ajustes"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"

type Result =
  | { ok: true }
  | { ok: false; error: string; issues?: Record<string, string[]> }
  | null

export function SettingsForm({ settings }: { settings: Settings | undefined }) {
  const [state, action, pending] = useActionState<Result, FormData>(
    updateSettings as (prev: Result, fd: FormData) => Promise<Result>,
    null
  )

  useEffect(() => {
    if (state?.ok) toast.success("Ajustes guardados")
    else if (state && !state.ok) toast.error(state.error)
  }, [state])

  const err = (k: string) => state && !state.ok ? state.issues?.[k]?.[0] : undefined

  return (
    <form action={action} className="grid gap-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="grid gap-2">
          <Label htmlFor="precioM2Default">Precio por m² (€)</Label>
          <Input
            id="precioM2Default"
            name="precioM2Default"
            inputMode="decimal"
            placeholder="35.00"
            defaultValue={settings?.precioM2Default ?? ""}
          />
          {err("precioM2Default") && (
            <p className="text-xs text-destructive">{err("precioM2Default")}</p>
          )}
        </div>
        <div className="grid gap-2">
          <Label htmlFor="precioHoraDefault">Precio por hora (€)</Label>
          <Input
            id="precioHoraDefault"
            name="precioHoraDefault"
            inputMode="decimal"
            placeholder="25.00"
            defaultValue={settings?.precioHoraDefault ?? ""}
          />
          {err("precioHoraDefault") && (
            <p className="text-xs text-destructive">{err("precioHoraDefault")}</p>
          )}
        </div>
        <div className="grid gap-2">
          <Label htmlFor="igicDefault">IGIC por defecto (%) *</Label>
          <Input
            id="igicDefault"
            name="igicDefault"
            inputMode="decimal"
            placeholder="7.00"
            required
            defaultValue={settings?.igicDefault ?? "7.00"}
          />
          {err("igicDefault") && (
            <p className="text-xs text-destructive">{err("igicDefault")}</p>
          )}
        </div>
      </div>
      <div className="grid gap-2">
        <Label htmlFor="condicionesPagoDefault">Condiciones de pago por defecto *</Label>
        <Textarea
          id="condicionesPagoDefault"
          name="condicionesPagoDefault"
          rows={3}
          defaultValue={
            settings?.condicionesPagoDefault ??
            "Forma de pago: 50% al inicio del trabajo, 25% a mitad de obra, 25% restante a la finalización."
          }
        />
        {err("condicionesPagoDefault") && (
          <p className="text-xs text-destructive">{err("condicionesPagoDefault")}</p>
        )}
      </div>
      <div className="flex justify-end">
        <Button type="submit" disabled={pending}>
          {pending ? "Guardando…" : "Guardar ajustes"}
        </Button>
      </div>
    </form>
  )
}
