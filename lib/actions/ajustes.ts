"use server"

import { eq } from "drizzle-orm"
import { revalidatePath } from "next/cache"
import { db, companies, settings } from "@/lib/db"
import { requireOwner } from "@/lib/session"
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
