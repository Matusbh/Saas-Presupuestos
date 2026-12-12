import { auth } from "@/lib/auth"
import { getAjustes } from "@/lib/actions/ajustes"
import Link from "next/link"
import { buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { Plus, Users, Settings, Sparkles } from "lucide-react"

export default async function DashboardPage() {
  const session = await auth()
  const nombre = session?.user.nombre ?? "usuario"
  const { settings } = await getAjustes()

  return (
    <div className="max-w-2xl grid gap-10">
      {/* Welcome */}
      <div>
        <p className="text-xs font-medium text-muted-foreground uppercase tracking-widest mb-2">
          PresuPro · Jaro Reformas
        </p>
        <h1 className="text-3xl font-semibold tracking-tight text-foreground">
          Hola, {nombre}
        </h1>
        <p className="text-muted-foreground mt-1.5">
          ¿Qué hacemos hoy?
        </p>
      </div>

      {/* Primary CTA */}
      <div className="rounded-xl border border-border bg-card p-6 flex flex-col sm:flex-row items-start sm:items-center gap-4 justify-between shadow-sm">
        <div>
          <h2 className="font-semibold text-foreground">Nuevo presupuesto</h2>
          <p className="text-sm text-muted-foreground mt-0.5">
            Crea un presupuesto para un cliente en menos de 5 minutos.
          </p>
        </div>
        <Link
          href="/presupuestos/nuevo"
          className={cn(buttonVariants({ variant: "default", size: "lg" }), "shrink-0 gap-2")}
        >
          <Plus className="size-4" />
          Crear presupuesto
        </Link>
      </div>

      {settings?.iaHabilitada && (
        <div className="rounded-xl border-2 border-primary/30 bg-card p-6 flex flex-col sm:flex-row items-start sm:items-center gap-4 justify-between shadow-sm">
          <div>
            <h2 className="font-semibold text-foreground">Presupuesto rápido</h2>
            <p className="text-sm text-muted-foreground mt-0.5">
              Escribe lo que has visto en la obra y te preparo un borrador con tus precios.
            </p>
          </div>
          <Link
            href="/presupuestos/rapido"
            className={cn(buttonVariants({ variant: "outline", size: "lg" }), "shrink-0 gap-2")}
          >
            <Sparkles className="size-4" />
            Escribir la obra
          </Link>
        </div>
      )}

      {/* Secondary links */}
      <div className="grid grid-cols-2 gap-3">
        <Link
          href="/presupuestos"
          className="group rounded-xl border border-border bg-card p-4 hover:border-primary/30 hover:shadow-sm transition-all duration-150"
        >
          <p className="text-xs text-muted-foreground mb-1">Ver todos</p>
          <p className="font-medium text-foreground group-hover:text-primary transition-colors">Presupuestos</p>
        </Link>
        <Link
          href="/clientes"
          className="group rounded-xl border border-border bg-card p-4 hover:border-primary/30 hover:shadow-sm transition-all duration-150"
        >
          <Users className="size-4 text-muted-foreground mb-2" />
          <p className="font-medium text-foreground group-hover:text-primary transition-colors">Clientes</p>
        </Link>
        <Link
          href="/ajustes"
          className="group rounded-xl border border-border bg-card p-4 hover:border-primary/30 hover:shadow-sm transition-all duration-150 col-span-2 sm:col-span-1"
        >
          <Settings className="size-4 text-muted-foreground mb-2" />
          <p className="font-medium text-foreground group-hover:text-primary transition-colors">Ajustes de empresa</p>
        </Link>
      </div>
    </div>
  )
}
