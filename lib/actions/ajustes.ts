"use server"

import { eq } from "drizzle-orm"
import { revalidatePath } from "next/cache"
import { db, companies, settings } from "@/lib/db"
import { users } from "@/lib/db/schema"
import { requireOwner } from "@/lib/session"
import bcrypt from "bcryptjs"
import {
  companySchema,
  normalizeCompany,
  settingsSchema,
} from "@/lib/validators/ajustes"

type Result = { ok: true } | { ok: false; error: string; issues?: Record<string, string[]> }

export async function getAjustes() {
  const { companyId } = await requireOwner()
  const [company] = await db.select().from(companies).where(eq(companies.id, companyId)).limit(1)
  const [cfg] = await db.select().from(settings).where(eq(settings.companyId, companyId)).limit(1)
  return { company, settings: cfg }
}

export async function updateCompany(_prev: unknown, formData: FormData): Promise<Result> {
  const { companyId } = await requireOwner()
  const parsed = companySchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) {
    return { ok: false, error: "Datos inválidos", issues: parsed.error.flatten().fieldErrors }
  }
  await db
    .update(companies)
    .set({ ...normalizeCompany(parsed.data), updatedAt: new Date() })
    .where(eq(companies.id, companyId))
  revalidatePath("/ajustes")
  return { ok: true }
}

export async function updateSettings(_prev: unknown, formData: FormData): Promise<Result> {
  const { companyId } = await requireOwner()
  const parsed = settingsSchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) {
    return { ok: false, error: "Datos inválidos", issues: parsed.error.flatten().fieldErrors }
  }
  const [existing] = await db
    .select({ id: settings.id })
    .from(settings)
    .where(eq(settings.companyId, companyId))
    .limit(1)

  if (existing) {
    await db
      .update(settings)
      .set({
        precioM2Default: parsed.data.precioM2Default,
        precioHoraDefault: parsed.data.precioHoraDefault,
        igicDefault: parsed.data.igicDefault,
        condicionesPagoDefault: parsed.data.condicionesPagoDefault,
        updatedAt: new Date(),
      })
      .where(eq(settings.companyId, companyId))
  } else {
    await db.insert(settings).values({
      companyId,
      precioM2Default: parsed.data.precioM2Default,
      precioHoraDefault: parsed.data.precioHoraDefault,
      igicDefault: parsed.data.igicDefault,
      condicionesPagoDefault: parsed.data.condicionesPagoDefault,
    })
  }
  revalidatePath("/ajustes")
  return { ok: true }
}

export async function cambiarPassword(_prev: unknown, formData: FormData): Promise<Result> {
  const { userId } = await requireOwner()

  const actual = formData.get("actual") as string
  const nueva = formData.get("nueva") as string
  const confirmar = formData.get("confirmar") as string

  if (!actual || !nueva || !confirmar) return { ok: false, error: "Todos los campos son obligatorios" }
  if (nueva.length < 8) return { ok: false, error: "La nueva contraseña debe tener al menos 8 caracteres" }
  if (nueva !== confirmar) return { ok: false, error: "Las contraseñas no coinciden" }

  const [user] = await db.select({ passwordHash: users.passwordHash }).from(users).where(eq(users.id, userId)).limit(1)
  if (!user) return { ok: false, error: "Usuario no encontrado" }

  const ok = await bcrypt.compare(actual, user.passwordHash)
  if (!ok) return { ok: false, error: "La contraseña actual no es correcta" }

  const hash = await bcrypt.hash(nueva, 10)
  await db.update(users).set({ passwordHash: hash }).where(eq(users.id, userId))

  return { ok: true }
}
