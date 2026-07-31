"use client"

import { useActionState, useState } from "react"
import { registrar } from "./actions"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardFooter } from "@/components/ui/card"
import Link from "next/link"

const initial = { error: null as string | null }

export function RegisterForm() {
  const [state, action, pending] = useActionState(registrar, initial)
  const [password, setPassword] = useState("")
  const [confirm, setConfirm] = useState("")

  const mismatch = confirm.length > 0 && password !== confirm

  return (
    <Card>
      <CardContent className="pt-6">
        <form action={action} className="grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor="nombreEmpresa">Nombre de tu empresa *</Label>
            <Input
              id="nombreEmpresa"
              name="nombreEmpresa"
              required
              placeholder="Ej: Reformas García"
              autoFocus
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="nombre">Tu nombre</Label>
            <Input
              id="nombre"
              name="nombre"
              placeholder="Opcional"
              autoComplete="name"
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="email">Email *</Label>
            <Input
              id="email"
              name="email"
              type="email"
              required
              autoComplete="email"
              placeholder="tu@empresa.com"
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="password">Contraseña *</Label>
            <Input
              id="password"
              name="password"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              placeholder="Mínimo 8 caracteres"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="confirmPassword">
              Repetir contraseña *
            </Label>
            <Input
              id="confirmPassword"
              name="confirmPassword"
              type="password"
              required
              autoComplete="new-password"
              placeholder="Escribe la contraseña otra vez"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              aria-invalid={mismatch || undefined}
            />
            {mismatch && (
              <p className="text-xs text-destructive">Las contraseñas no coinciden</p>
            )}
          </div>

          {state.error && (
            <p className="text-sm text-destructive">{state.error}</p>
          )}

          <Button type="submit" disabled={pending || mismatch} className="w-full">
            {pending ? "Creando cuenta…" : "Crear cuenta"}
          </Button>
        </form>
      </CardContent>
      <CardFooter className="justify-center">
        <p className="text-sm text-muted-foreground">
          ¿Ya tienes cuenta?{" "}
          <Link href="/login" className="text-foreground font-medium hover:underline underline-offset-4">
            Inicia sesión
          </Link>
        </p>
      </CardFooter>
    </Card>
  )
}
