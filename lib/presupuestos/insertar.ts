import "server-only"
import { db, presupuestos, lineas } from "@/lib/db"
import { siguienteNumero } from "@/lib/numeracion"

type Unidad = "m2" | "h" | "ud" | "ml" | "m3" | "kg"

export type LineaNueva = {
  descripcion: string
  cantidad: string
  unidad: Unidad
  precioUnitario: string
  igicLinea: string | null
  origen?: "manual" | "ia"
  revisada?: boolean
  precioSugerido?: boolean
}

/**
 * Inserta un presupuesto (siempre en estado borrador) con sus líneas.
 * La usan el formulario normal y el presupuesto rápido con IA, para que
 * la numeración y los valores por defecto sean idénticos en los dos caminos.
 * Quien la llama ya ha validado los datos y comprobado la sesión.
 */
export async function insertarPresupuesto(
  companyId: string,
  data: {
    clienteId: string
    fecha: Date
    titulo: string | null
    descripcionObra: string | null
    igic: string
    condicionesPago: string
    notas: string | null
  },
  nuevasLineas: LineaNueva[]
): Promise<string> {
  const anio = data.fecha.getFullYear()
  const numero = await siguienteNumero(companyId, anio)

  const [row] = await db
    .insert(presupuestos)
    .values({ companyId, numero, anio, estado: "borrador", ...data })
    .returning({ id: presupuestos.id })

  if (nuevasLineas.length > 0) {
    await db.insert(lineas).values(
      nuevasLineas.map((l, idx) => ({
        presupuestoId: row.id,
        orden: idx,
        descripcion: l.descripcion,
        cantidad: l.cantidad,
        unidad: l.unidad,
        precioUnitario: l.precioUnitario,
        igicLinea: l.igicLinea,
        origen: l.origen ?? "manual",
        revisada: l.revisada ?? true,
        precioSugerido: l.precioSugerido ?? false,
      }))
    )
  }
  return row.id
}
