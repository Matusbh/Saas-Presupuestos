import Link from "next/link"
import { listClientes } from "@/lib/actions/clientes"
import { getAjustes } from "@/lib/actions/ajustes"
import { buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { RapidoForm } from "./rapido-form"

export default async function PresupuestoRapidoPage() {
  const [clientes, { settings }] = await Promise.all([listClientes(), getAjustes()])

  return (
    <div className="grid gap-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Presupuesto rápido</h1>
        <p className="text-muted-foreground mt-1">
          Escribe lo que has visto en la obra. PresuPro prepara un borrador con tus precios y tú lo
          revisas línea a línea.
        </p>
      </div>

      {!settings?.iaHabilitada ? (
        <div className="border rounded-lg p-6 text-muted-foreground">
          El presupuesto rápido no está activado para tu empresa. Mientras tanto puedes{" "}
          <Link href="/presupuestos/nuevo" className="underline">
            hacer el presupuesto a mano
          </Link>
          .
        </div>
      ) : clientes.length === 0 ? (
        <div className="border rounded-lg p-6 text-center text-muted-foreground grid gap-3 justify-items-center">
          <p>Primero crea un cliente.</p>
          <Link href="/clientes" className={cn(buttonVariants({ variant: "outline" }))}>
            Ir a Clientes
          </Link>
        </div>
      ) : (
        <RapidoForm clientes={clientes.map((c) => ({ id: c.id, nombre: c.nombre }))} />
      )}
    </div>
  )
}
