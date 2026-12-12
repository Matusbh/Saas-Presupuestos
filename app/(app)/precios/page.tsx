import { listCatalogo } from "@/lib/actions/catalogo"
import { PreciosView } from "./precios-view"

export default async function PreciosPage() {
  const partidas = await listCatalogo()
  return (
    <div className="grid gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Precios</h1>
        <p className="text-muted-foreground text-sm mt-1">
          Tus partidas y sus precios. El presupuesto rápido usa siempre estos precios.
          Cambia uno y pulsa Guardar.
        </p>
      </div>
      <PreciosView
        partidas={partidas.map((p) => ({
          id: p.id,
          concepto: p.concepto,
          unidad: p.unidad,
          precio: p.precio,
        }))}
      />
    </div>
  )
}
