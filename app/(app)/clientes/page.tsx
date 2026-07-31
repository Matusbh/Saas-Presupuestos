import { listClientes } from "@/lib/actions/clientes"
import { ClientesView } from "./clientes-view"

export default async function ClientesPage() {
  const data = await listClientes()
  return (
    <div className="grid gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Clientes</h1>
        <p className="text-muted-foreground text-sm mt-1">
          Añade y gestiona clientes para asociar a presupuestos.
        </p>
      </div>
      <ClientesView clientes={data} />
    </div>
  )
}
