import * as dotenv from "dotenv"
dotenv.config({ path: ".env.local" })

import { neon } from "@neondatabase/serverless"
import { drizzle } from "drizzle-orm/neon-http"
import bcrypt from "bcryptjs"
import { eq } from "drizzle-orm"
import * as schema from "../lib/db/schema"

async function main() {
  const sql = neon(process.env.DATABASE_URL!)
  const db = drizzle(sql, { schema })

  console.log("Sembrando datos iniciales…")

  const existing = await db
    .select()
    .from(schema.users)
    .where(eq(schema.users.email, "admin@jaroreformas.es"))
    .limit(1)

  if (existing.length > 0) {
    console.log("Usuario admin ya existe, saltando seed.")
    return
  }

  const [company] = await db
    .insert(schema.companies)
    .values({
      nombre: "Jaro Reformas",
      telefono: "+34 608720683",
      email: "jaro962@gmail.com",
    })
    .returning()

  await db.insert(schema.settings).values({
    companyId: company.id,
    precioM2Default: "35.00",
    precioHoraDefault: "25.00",
    igicDefault: "7.00",
  })

  const passwordHash = await bcrypt.hash("cambia-esto-al-entrar", 10)
  await db.insert(schema.users).values({
    companyId: company.id,
    email: "admin@jaroreformas.es",
    passwordHash,
    nombre: "Administradora",
    rol: "owner",
  })

  console.log("Seed completo.")
  console.log("Login: admin@jaroreformas.es / cambia-esto-al-entrar")
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
