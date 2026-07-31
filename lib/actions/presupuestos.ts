"use server"

import { and, desc, eq } from "drizzle-orm"
import { revalidatePath } from "next/cache"
import { db, presupuestos, lineas, clientes } from "@/lib/db"
import { requireOwner } from "@/lib/session"
import {
  presupuestoSchema,
  estadoEnumSchema,
  type PresupuestoInput,
} from "@/lib/validators/presupuesto"
import { siguienteNumero } from "@/lib/numeracion"

type Result =
  | { ok: true; id: string }
  | { ok: false; error: string; issues?: Record<string, string[]> }

export async function listPresupuestos() {
  const { companyId } = await requireOwner()
  return db
    .select({
      id: presupuestos.id,
      numero: presupuestos.numero,
      fecha: presupuestos.fecha,
      titulo: presupuestos.titulo,
      estado: presupuestos.estado,
      igic: presupuestos.igic,
      clienteNombre: clientes.nombre,
      clienteId: presupuestos.clienteId,
    })
    .from(presupuestos)
    .innerJoin(clientes, eq(clientes.id, presupuestos.clienteId))
    .where(eq(presupuestos.companyId, companyId))
    .orderBy(desc(presupuestos.fecha), desc(presupuestos.numero))
}

export async function getPresupuestoCompleto(id: string) {
  const { companyId } = await requireOwner()
  const [row] = await db
    .select()
    .from(presupuestos)
    .where(and(eq(presupuestos.id, id), eq(presupuestos.companyId, companyId)))
    .limit(1)
  if (!row) return null
  const [cliente] = await db
    .select()
    .from(clientes)
    .where(eq(clientes.id, row.clienteId))
    .limit(1)
  const lineasRows = await db
    .select()
    .from(lineas)
    .where(eq(lineas.presupuestoId, id))
    .orderBy(lineas.orden, lineas.createdAt)
  return { presupuesto: row, cliente, lineas: lineasRows }
}

export async function crearPresupuesto(input: PresupuestoInput): Promise<Result> {
  const { companyId } = await requireOwner()
  const parsed = presupuestoSchema.safeParse(input)
  if (!parsed.success) {
    return { ok: false, error: "Datos inválidos", issues: parsed.error.flatten().fieldErrors as Record<string, string[]> }
  }
  const data = parsed.data
  const fecha = new Date(data.fecha)
  const anio = fecha.getFullYear()
  const numero = await siguienteNumero(companyId, anio)

  const [row] = await db
    .insert(presupuestos)
    .values({
      companyId,
      clienteId: data.clienteId,
      numero,
      anio,
      fecha,
      titulo: data.titulo || null,
      descripcionObra: data.descripcionObra || null,
      estado: "borrador",
      igic: data.igic,
      condicionesPago: data.condicionesPago,
      notas: data.notas || null,
    })
    .returning({ id: presupuestos.id })

  await db.insert(lineas).values(
    data.lineas.map((l, idx) => ({
      presupuestoId: row.id,
      orden: idx,
      descripcion: l.descripcion,
      cantidad: l.cantidad,
      unidad: l.unidad,
      precioUnitario: l.precioUnitario,
      igicLinea: l.igicLinea,
    }))
  )

  revalidatePath("/presupuestos")
  return { ok: true, id: row.id }
}

export async function actualizarPresupuesto(
  id: string,
  input: PresupuestoInput
): Promise<Result> {
  const { companyId } = await requireOwner()
  const parsed = presupuestoSchema.safeParse(input)
  if (!parsed.success) {
    return { ok: false, error: "Datos inválidos", issues: parsed.error.flatten().fieldErrors as Record<string, string[]> }
  }
  const data = parsed.data

  const [existing] = await db
    .select()
    .from(presupuestos)
    .where(and(eq(presupuestos.id, id), eq(presupuestos.companyId, companyId)))
    .limit(1)
  if (!existing) return { ok: false, error: "Presupuesto no encontrado" }

  const yaEnviado = existing.estado !== "borrador"
  const existingLineas = await db.select().from(lineas).where(eq(lineas.presupuestoId, id))
  const existingIds = new Set(existingLineas.map((l) => l.id))

  await db
    .update(presupuestos)
    .set({
      clienteId: data.clienteId,
      fecha: new Date(data.fecha),
      titulo: data.titulo || null,
      descripcionObra: data.descripcionObra || null,
      igic: data.igic,
      condicionesPago: data.condicionesPago,
      notas: data.notas || null,
      updatedAt: new Date(),
    })
    .where(eq(presupuestos.id, id))

  const idsRecibidos = new Set(data.lineas.filter((l) => l.id).map((l) => l.id!))
  const idsBorrar = [...existingIds].filter((i) => !idsRecibidos.has(i))
  if (idsBorrar.length > 0) {
    for (const bid of idsBorrar) {
      await db.delete(lineas).where(eq(lineas.id, bid))
    }
  }

  for (let idx = 0; idx < data.lineas.length; idx++) {
    const l = data.lineas[idx]
    if (l.id && existingIds.has(l.id)) {
      const prev = existingLineas.find((x) => x.id === l.id)!
      await db
        .update(lineas)
        .set({
          orden: idx,
          descripcion: l.descripcion,
          cantidad: l.cantidad,
          unidad: l.unidad,
          precioUnitario: l.precioUnitario,
          igicLinea: l.igicLinea,
          anadidaPosteriormente: prev.anadidaPosteriormente,
          fechaAnadida: prev.fechaAnadida,
        })
        .where(eq(lineas.id, l.id))
    } else {
      await db.insert(lineas).values({
        presupuestoId: id,
        orden: idx,
        descripcion: l.descripcion,
        cantidad: l.cantidad,
        unidad: l.unidad,
        precioUnitario: l.precioUnitario,
        igicLinea: l.igicLinea,
        anadidaPosteriormente: yaEnviado,
        fechaAnadida: yaEnviado ? new Date() : null,
      })
    }
  }

  revalidatePath("/presupuestos")
  revalidatePath(`/presupuestos/${id}`)
  return { ok: true, id }
}

export async function cambiarEstadoPresupuesto(id: string, estado: string): Promise<Result> {
  const { companyId } = await requireOwner()
  const parsed = estadoEnumSchema.safeParse(estado)
  if (!parsed.success) return { ok: false, error: "Estado inválido" }

  const set: Record<string, unknown> = { estado: parsed.data, updatedAt: new Date() }
  if (parsed.data === "enviado") set.fechaEnviado = new Date()

  const res = await db
    .update(presupuestos)
    .set(set)
    .where(and(eq(presupuestos.id, id), eq(presupuestos.companyId, companyId)))
    .returning({ id: presupuestos.id })
  if (res.length === 0) return { ok: false, error: "Presupuesto no encontrado" }

  revalidatePath("/presupuestos")
  revalidatePath(`/presupuestos/${id}`)
  return { ok: true, id }
}

export async function borrarPresupuesto(id: string): Promise<Result> {
  const { companyId } = await requireOwner()
  const res = await db
    .delete(presupuestos)
    .where(and(eq(presupuestos.id, id), eq(presupuestos.companyId, companyId)))
    .returning({ id: presupuestos.id })
  if (res.length === 0) return { ok: false, error: "Presupuesto no encontrado" }
  revalidatePath("/presupuestos")
  return { ok: true, id }
}
