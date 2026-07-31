"use server"

import { and, eq, desc } from "drizzle-orm"
import { revalidatePath } from "next/cache"
import { db, clientes } from "@/lib/db"
import { requireOwner } from "@/lib/session"
import { clienteSchema, normalizeCliente } from "@/lib/validators/cliente"

type ActionResult = { ok: true; id?: string } | { ok: false; error: string; issues?: Record<string, string[]> }

export async function listClientes() {
  const { companyId } = await requireOwner()
  return db
    .select()
    .from(clientes)
    .where(eq(clientes.companyId, companyId))
    .orderBy(desc(clientes.updatedAt))
}

export async function getCliente(id: string) {
  const { companyId } = await requireOwner()
  const [row] = await db
    .select()
    .from(clientes)
    .where(and(eq(clientes.id, id), eq(clientes.companyId, companyId)))
    .limit(1)
  return row ?? null
}

export async function crearCliente(_prev: unknown, formData: FormData): Promise<ActionResult> {
  const { companyId } = await requireOwner()
  const parsed = clienteSchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) {
    return { ok: false, error: "Datos inválidos", issues: parsed.error.flatten().fieldErrors }
  }
  const [row] = await db
    .insert(clientes)
    .values({ companyId, ...normalizeCliente(parsed.data) })
    .returning({ id: clientes.id })
  revalidatePath("/clientes")
  return { ok: true, id: row.id }
}

export async function actualizarCliente(id: string, _prev: unknown, formData: FormData): Promise<ActionResult> {
  const { companyId } = await requireOwner()
  const parsed = clienteSchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) {
    return { ok: false, error: "Datos inválidos", issues: parsed.error.flatten().fieldErrors }
  }
  const result = await db
    .update(clientes)
    .set({ ...normalizeCliente(parsed.data), updatedAt: new Date() })
    .where(and(eq(clientes.id, id), eq(clientes.companyId, companyId)))
    .returning({ id: clientes.id })
  if (result.length === 0) return { ok: false, error: "Cliente no encontrado" }
  revalidatePath("/clientes")
  return { ok: true, id }
}

export async function borrarCliente(id: string): Promise<ActionResult> {
  const { companyId } = await requireOwner()
  try {
    const result = await db
      .delete(clientes)
      .where(and(eq(clientes.id, id), eq(clientes.companyId, companyId)))
      .returning({ id: clientes.id })
    if (result.length === 0) return { ok: false, error: "Cliente no encontrado" }
    revalidatePath("/clientes")
    return { ok: true }
  } catch {
    return {
      ok: false,
      error: "No se puede borrar: tiene presupuestos asociados",
    }
  }
}
