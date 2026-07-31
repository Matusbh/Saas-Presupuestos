"use client"

import { useEffect, useState } from "react"
import { useGuestStore, expiresAtLabel } from "@/lib/guest/store"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { ClientesTab } from "./clientes-tab"
import { PresupuestosTab } from "./presupuestos-tab"
import { AjustesTab } from "./ajustes-tab"

export default function DemoPage() {
  const [mounted, setMounted] = useState(false)
  const createdAt = useGuestStore((s) => s.createdAt)
  const isExpired = useGuestStore((s) => s.isExpired)
  const reset = useGuestStore((s) => s.reset)
  const clientes = useGuestStore((s) => s.clientes.length)
  const presupuestos = useGuestStore((s) => s.presupuestos.length)

  useEffect(() => {
    setMounted(true)
    if (isExpired()) reset()
  }, [isExpired, reset])

  if (!mounted) return null

  return (
    <div className="grid gap-6">
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Playground demo</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Trastea con clientes y presupuestos. Todo se guarda en tu navegador.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Badge variant="outline">Caduca a las {expiresAtLabel(createdAt)}</Badge>
          <Button variant="outline" size="sm" onClick={() => reset()}>
            Reiniciar demo
          </Button>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <Card>
          <CardHeader>
            <CardDescription>Clientes</CardDescription>
            <CardTitle className="text-3xl">{clientes}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Presupuestos</CardDescription>
            <CardTitle className="text-3xl">{presupuestos}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Modo</CardDescription>
            <CardTitle className="text-lg">Demo local</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Cero datos enviados al servidor.
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="presupuestos" className="grid gap-4">
        <TabsList>
          <TabsTrigger value="presupuestos">Presupuestos</TabsTrigger>
          <TabsTrigger value="clientes">Clientes</TabsTrigger>
          <TabsTrigger value="ajustes">Ajustes</TabsTrigger>
        </TabsList>
        <TabsContent value="presupuestos"><PresupuestosTab /></TabsContent>
        <TabsContent value="clientes"><ClientesTab /></TabsContent>
        <TabsContent value="ajustes"><AjustesTab /></TabsContent>
      </Tabs>
    </div>
  )
}
