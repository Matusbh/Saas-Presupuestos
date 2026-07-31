"use client"

import { useActionState } from "react"
import { loginOwner, loginGuest } from "./actions"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardFooter } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import Link from "next/link"

const initial = { error: null as string | null }

export function LoginForm() {
  const [state, action, pending] = useActionState(loginOwner, initial)

  return (
    <Card>
      <CardContent className="pt-6">
        <form action={action} className="grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              name="email"
              type="email"
              required
              autoComplete="email"
              placeholder="admin@jaroreformas.es"
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="password">Contraseña</Label>
            <Input
              id="password"
              name="password"
              type="password"
              required
              autoComplete="current-password"
            />
          </div>
          {state.error && (
            <p className="text-sm text-destructive">{state.error}</p>
          )}
          <Button type="submit" disabled={pending} className="w-full">
            {pending ? "Entrando…" : "Entrar"}
          </Button>
        </form>
      </CardContent>
      <CardFooter className="flex-col gap-3">
        <div className="flex items-center gap-3 w-full">
          <Separator className="flex-1" />
          <span className="text-xs text-muted-foreground">o</span>
          <Separator className="flex-1" />
        </div>
        <form action={loginGuest} className="w-full">
          <Button type="submit" variant="outline" className="w-full">
            Entrar como invitado
          </Button>
        </form>
        <p className="text-xs text-muted-foreground text-center">
          El modo invitado usa datos de prueba locales que caducan en 1 hora.
        </p>
        <p className="text-sm text-muted-foreground text-center">
          ¿Sin cuenta?{" "}
          <Link href="/registro" className="text-foreground font-medium hover:underline underline-offset-4">
            Crear cuenta
          </Link>
        </p>
      </CardFooter>
    </Card>
  )
}
