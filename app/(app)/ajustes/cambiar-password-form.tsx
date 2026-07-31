"use client"

import { useActionState, useState, useEffect } from "react"
import { cambiarPassword } from "@/lib/actions/ajustes"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { toast } from "sonner"

type State = { ok: true } | { ok: false; error: string | null }
const initial: State = { ok: false, error: null }

export function CambiarPasswordForm() {
  const [state, action, pending] = useActionState(cambiarPassword, initial)
  const [nueva, setNueva] = useState("")
  const [confirmar, setConfirmar] = useState("")

  const mismatch = confirmar.length > 0 && nueva !== confirmar

  useEffect(() => {
    if (state.ok) toast.success("Contraseña actualizada")
  }, [state.ok])

  return (
    <form action={action} className="grid gap-4 max-w-sm">
      <div className="grid gap-2">
        <Label htmlFor="actual">Contraseña actual</Label>
        <Input
          id="actual"
          name="actual"
          type="password"
          required
          autoComplete="current-password"
        />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="nueva">Nueva contraseña</Label>
        <Input
          id="nueva"
          name="nueva"
          type="password"
          required
          minLength={8}
          autoComplete="new-password"
          placeholder="Mínimo 8 caracteres"
          value={nueva}
          onChange={(e) => setNueva(e.target.value)}
        />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="confirmar">Repetir nueva contraseña</Label>
        <Input
          id="confirmar"
          name="confirmar"
          type="password"
          required
          autoComplete="new-password"
          placeholder="Escribe la contraseña otra vez"
          value={confirmar}
          onChange={(e) => setConfirmar(e.target.value)}
          aria-invalid={mismatch || undefined}
        />
        {mismatch && (
          <p className="text-xs text-destructive">Las contraseñas no coinciden</p>
        )}
      </div>

      {!state.ok && state.error && (
        <p className="text-sm text-destructive">{state.error}</p>
      )}

      <div className="flex justify-end">
        <Button type="submit" disabled={pending || mismatch}>
          {pending ? "Guardando…" : "Cambiar contraseña"}
        </Button>
      </div>
    </form>
  )
}
