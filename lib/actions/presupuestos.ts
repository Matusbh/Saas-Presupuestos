"use server"

import { and, desc, eq, sql } from "drizzle-orm"
import { revalidatePath } from "next/cache"
import { db, presupuestos, lineas, clientes, catalogoPartidas } from "@/lib/db"
import { requireOwner } from "@/lib/session"
import {
  presupuestoSchema,
  estadoEnumSchema,
  type PresupuestoInput,
} from "@/lib/validators/presupuesto"
import { insertarPresupuesto } from "@/lib/presupuestos/insertar"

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
  const id = await insertarPresupuesto(
    companyId,
    {
      clienteId: data.clienteId,
      fecha: new Date(data.fecha),
      titulo: data.titulo || null,
      descripcionObra: data.descripcionObra || null,
      igic: data.igic,
      condicionesPago: data.condicionesPago,
      notas: data.notas || null,
    },
    // Lo que se crea desde el formulario es siempre manual.
    data.lineas.map((l) => ({
      descripcion: l.descripcion,
      cantidad: l.cantidad,
      unidad: l.unidad,
      precioUnitario: l.precioUnitario,
      igicLinea: l.igicLinea,
    }))
  )

  revalidatePath("/presupuestos")
  return { ok: true, id }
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
      // origen: siempre el de la base de datos. revisada: una línea manual siempre lo está;
      // una de la IA pasa a revisada cuando el usuario la confirma (y no vuelve atrás).
      // precioSugerido: solo puede pasar de true a false (cuando el usuario pone su precio).
      const revisada = prev.origen === "manual" || prev.revisada || l.revisada === true
      const precioSugerido = prev.precioSugerido && l.precioSugerido !== false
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
          revisada,
          precioSugerido,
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

  await guardarPreciosEnCatalogo(companyId, data.lineas)

  revalidatePath("/presupuestos")
  revalidatePath(`/presupuestos/${id}`)
  return { ok: true, id }
}

/**
 * Casilla "Guardar este precio en mis Precios" del editor: si ya existe una partida
 * con el mismo concepto (sin distinguir mayúsculas), se actualiza; si no, se crea.
 */
async function guardarPreciosEnCatalogo(companyId: string, lineasInput: PresupuestoInput["lineas"]) {
  for (const l of lineasInput) {
    if (!l.guardarEnCatalogo) continue
    const concepto = l.descripcion.trim()
    const [existente] = await db
      .select({ id: catalogoPartidas.id })
      .from(catalogoPartidas)
      .where(
        and(
          eq(catalogoPartidas.companyId, companyId),
          sql`lower(${catalogoPartidas.concepto}) = lower(${concepto})`
        )
      )
      .limit(1)
    if (existente) {
      await db
        .update(catalogoPartidas)
        .set({ unidad: l.unidad, precio: l.precioUnitario, updatedAt: new Date() })
        .where(eq(catalogoPartidas.id, existente.id))
    } else {
      await db
        .insert(catalogoPartidas)
        .values({ companyId, concepto, unidad: l.unidad, precio: l.precioUnitario })
    }
  }
}

/** Líneas propuestas por la IA que el usuario aún no ha confirmado. */
async function contarLineasIaPendientes(presupuestoId: string) {
  const rows = await db
    .select({ id: lineas.id })
    .from(lineas)
    .where(
      and(
        eq(lineas.presupuestoId, presupuestoId),
        eq(lineas.origen, "ia"),
        eq(lineas.revisada, false)
      )
    )
  return rows.length
}

export async function cambiarEstadoPresupuesto(id: string, estado: string): Promise<Result> {
  const { companyId } = await requireOwner()
  const parsed = estadoEnumSchema.safeParse(estado)
  if (!parsed.success) return { ok: false, error: "Estado inválido" }

  // Un borrador de la IA nunca se da por bueno solo: no se puede enviar ni aceptar
  // con líneas sin revisar. Se comprueba aquí, en el servidor, no solo en la pantalla.
  if (parsed.data !== "borrador" && parsed.data !== "rechazado") {
    const [propio] = await db
      .select({ id: presupuestos.id })
      .from(presupuestos)
      .where(and(eq(presupuestos.id, id), eq(presupuestos.companyId, companyId)))
      .limit(1)
    if (!propio) return { ok: false, error: "Presupuesto no encontrado" }
    const pendientes = await contarLineasIaPendientes(id)
    if (pendientes > 0) {
      return {
        ok: false,
        error: `Revisa antes ${pendientes === 1 ? "la línea propuesta" : `las ${pendientes} líneas propuestas`} por la IA (botón Editar).`,
      }
    }
  }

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
