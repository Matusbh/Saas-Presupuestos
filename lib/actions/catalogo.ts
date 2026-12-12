"use server"

import { and, asc, eq } from "drizzle-orm"
import { revalidatePath } from "next/cache"
import { db, catalogoPartidas } from "@/lib/db"
import { requireOwner } from "@/lib/session"
import { partidaCatalogoSchema, type PartidaCatalogoInput } from "@/lib/validators/catalogo"

type Result = { ok: true; id: string } | { ok: false; error: string }

export async function listCatalogo() {
  const { companyId } = await requireOwner()
  return db
    .select()
    .from(catalogoPartidas)
    .where(eq(catalogoPartidas.companyId, companyId))
    .orderBy(asc(catalogoPartidas.concepto))
}

export async function crearPartida(input: PartidaCatalogoInput): Promise<Result> {
  const { companyId } = await requireOwner()
  const parsed = partidaCatalogoSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Datos inválidos" }
  const [row] = await db
    .insert(catalogoPartidas)
    .values({ companyId, ...parsed.data })
    .returning({ id: catalogoPartidas.id })
  revalidatePath("/precios")
  return { ok: true, id: row.id }
}

export async function actualizarPartida(id: string, input: PartidaCatalogoInput): Promise<Result> {
  const { companyId } = await requireOwner()
  const parsed = partidaCatalogoSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Datos inválidos" }
  const res = await db
    .update(catalogoPartidas)
    .set({ ...parsed.data, updatedAt: new Date() })
    .where(and(eq(catalogoPartidas.id, id), eq(catalogoPartidas.companyId, companyId)))
    .returning({ id: catalogoPartidas.id })
  if (res.length === 0) return { ok: false, error: "Partida no encontrada" }
  revalidatePath("/precios")
  return { ok: true, id }
}

export async function borrarPartida(id: string): Promise<Result> {
  const { companyId } = await requireOwner()
  // Las líneas de presupuesto copian concepto y precio, así que borrar del catálogo
  // no altera presupuestos ya hechos.
  const res = await db
    .delete(catalogoPartidas)
    .where(and(eq(catalogoPartidas.id, id), eq(catalogoPartidas.companyId, companyId)))
    .returning({ id: catalogoPartidas.id })
  if (res.length === 0) return { ok: false, error: "Partida no encontrada" }
  revalidatePath("/precios")
  return { ok: true, id }
}
