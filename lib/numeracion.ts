import { sql } from "drizzle-orm"
import { db, contadoresAnuales } from "@/lib/db"
export { formatearNumero } from "./numeracion-format"
import { formatearNumero } from "./numeracion-format"

export async function siguienteNumero(companyId: string, anio: number) {
  const [row] = await db
    .insert(contadoresAnuales)
    .values({ companyId, anio, ultimoNumero: 1 })
    .onConflictDoUpdate({
      target: [contadoresAnuales.companyId, contadoresAnuales.anio],
      set: { ultimoNumero: sql`${contadoresAnuales.ultimoNumero} + 1` },
    })
    .returning({ n: contadoresAnuales.ultimoNumero })
  return formatearNumero(anio, row.n)
}
