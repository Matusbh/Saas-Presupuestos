import { auth } from "@/lib/auth"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import Link from "next/link"
import { buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"

export default async function DashboardPage() {
  const session = await auth()
  const nombre = session?.user.nombre ?? "usuario"

  return (
    <div className="grid gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Hola, {nombre}</h1>
        <p className="text-muted-foreground text-sm mt-1">
          Bienvenida a PresuPro. Aquí verás resumen de presupuestos y accesos rápidos.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Nuevo presupuesto</CardTitle>
          </CardHeader>
          <CardContent>
            <Link
              href="/presupuestos/nuevo"
              className={cn(buttonVariants({ variant: "default" }), "w-full")}
            >
              Crear
            </Link>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Clientes</CardTitle>
          </CardHeader>
          <CardContent>
            <Link
              href="/clientes"
              className={cn(buttonVariants({ variant: "secondary" }), "w-full")}
            >
              Ver clientes
            </Link>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Ajustes</CardTitle>
          </CardHeader>
          <CardContent>
            <Link
              href="/ajustes"
              className={cn(buttonVariants({ variant: "secondary" }), "w-full")}
            >
              Configurar
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
