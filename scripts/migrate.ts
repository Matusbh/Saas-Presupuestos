import * as dotenv from "dotenv"
dotenv.config({ path: ".env.local" })

import { neon } from "@neondatabase/serverless"
import { drizzle } from "drizzle-orm/neon-http"
import { migrate } from "drizzle-orm/neon-http/migrator"

async function main() {
  const sql = neon(process.env.DATABASE_URL!)
  const db = drizzle(sql)
  console.log("Aplicando migraciones…")
  await migrate(db, { migrationsFolder: "./drizzle" })
  console.log("Migraciones aplicadas.")
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
