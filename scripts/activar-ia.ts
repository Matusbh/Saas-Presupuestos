/**
 * Enciende o apaga el presupuesto rápido (IA) para la empresa de un usuario.
 * Lo ejecuta quien mantiene PresuPro, nunca la propia empresa desde la app:
 * el registro es abierto y la IA cuesta dinero.
 *
 *   npx tsx scripts/activar-ia.ts admin@jaroreformas.es        # activar
 *   npx tsx scripts/activar-ia.ts admin@jaroreformas.es off    # desactivar
 */
import * as dotenv from "dotenv"
dotenv.config({ path: ".env.local" })

import { neon } from "@neondatabase/serverless"
import { drizzle } from "drizzle-orm/neon-http"
import { eq } from "drizzle-orm"
import { settings, users } from "../lib/db/schema"

async function main() {
  const [email, modo] = process.argv.slice(2)
  if (!email) throw new Error("Uso: npx tsx scripts/activar-ia.ts <email> [off]")
  const activar = modo !== "off"

  const db = drizzle(neon(process.env.DATABASE_URL!))
  const [user] = await db
    .select({ companyId: users.companyId })
    .from(users)
    .where(eq(users.email, email.toLowerCase()))
    .limit(1)
  if (!user) throw new Error(`No existe ningún usuario con email ${email}`)

  const res = await db
    .update(settings)
    .set({ iaHabilitada: activar, updatedAt: new Date() })
    .where(eq(settings.companyId, user.companyId))
    .returning({ id: settings.id })
  if (res.length === 0) {
    await db.insert(settings).values({ companyId: user.companyId, iaHabilitada: activar })
  }
  console.log(`IA ${activar ? "activada" : "desactivada"} para la empresa de ${email}`)
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err)
  process.exit(1)
})
