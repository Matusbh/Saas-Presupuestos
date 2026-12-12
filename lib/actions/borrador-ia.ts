"use server"

import { and, asc, count, eq, gt, sql } from "drizzle-orm"
import { revalidatePath } from "next/cache"
import { db, catalogoPartidas, clientes, generacionesIa, settings } from "@/lib/db"
import { requireOwner } from "@/lib/session"
import { borradorIaInputSchema, type BorradorIaInput } from "@/lib/ia/esquema"
import { catalogoParaPrompt, construirLineas, prepararCatalogo } from "@/lib/ia/construir-lineas"
import { ErrorIa, extraerPartidas, MODELO_POR_DEFECTO } from "@/lib/ia/gemini"
import { insertarPresupuesto } from "@/lib/presupuestos/insertar"

type Result = { ok: true; id: string; avisos: string[] } | { ok: false; error: string }

const LIMITE_DIARIO_POR_DEFECTO = 20
const CONDICIONES_POR_DEFECTO =
  "Forma de pago: 50% al inicio del trabajo, 25% a mitad de obra, 25% restante a la finalización."

/**
 * Presupuesto rápido: texto libre → presupuesto en borrador con líneas marcadas como IA.
 *
 * Orden de comprobaciones (de la más barata a la más cara): sesión → datos →
 * cliente de esta empresa → IA activada → límite diario → llamada a la IA.
 * Nada de esto se puede saltar desde el navegador porque todo se decide aquí.
 *
 * `fuente` está preparado para la voz: el día que exista, se transcribe el audio
 * y se llama a esta misma lógica con fuente "voz".
 */
export async function generarBorradorIA(input: BorradorIaInput): Promise<Result> {
  const { companyId } = await requireOwner()

  const parsed = borradorIaInputSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Datos inválidos" }
  const { clienteId, texto } = parsed.data

  const [cliente] = await db
    .select({ id: clientes.id })
    .from(clientes)
    .where(and(eq(clientes.id, clienteId), eq(clientes.companyId, companyId)))
    .limit(1)
  if (!cliente) return { ok: false, error: "Cliente no encontrado" }

  const [cfg] = await db.select().from(settings).where(eq(settings.companyId, companyId)).limit(1)
  if (!cfg?.iaHabilitada) {
    return { ok: false, error: "El presupuesto rápido no está activado para tu empresa." }
  }

  // Ventana móvil de 24 h: no depende de zonas horarias. Cuenta también los intentos
  // fallidos, para que nadie pueda gastar cuota a base de errores.
  const limite = Number(process.env.IA_LIMITE_DIARIO) || LIMITE_DIARIO_POR_DEFECTO
  const [{ usadas }] = await db
    .select({ usadas: count() })
    .from(generacionesIa)
    .where(
      and(
        eq(generacionesIa.companyId, companyId),
        gt(generacionesIa.createdAt, sql`now() - interval '24 hours'`)
      )
    )
  if (usadas >= limite) {
    return { ok: false, error: `Has llegado al límite de ${limite} presupuestos rápidos en 24 horas.` }
  }

  const catalogo = prepararCatalogo(
    await db
      .select({
        id: catalogoPartidas.id,
        concepto: catalogoPartidas.concepto,
        unidad: catalogoPartidas.unidad,
        precio: catalogoPartidas.precio,
      })
      .from(catalogoPartidas)
      .where(eq(catalogoPartidas.companyId, companyId))
      .orderBy(asc(catalogoPartidas.concepto))
  )

  let resultado
  try {
    resultado = await extraerPartidas({ texto, catalogoTexto: catalogoParaPrompt(catalogo) })
  } catch (e) {
    const err = e instanceof ErrorIa ? e : new ErrorIa("proveedor", "Error inesperado")
    await db.insert(generacionesIa).values({
      companyId,
      texto,
      fuente: "texto",
      modelo: process.env.GEMINI_MODEL || MODELO_POR_DEFECTO,
      error: `${err.codigo}: ${err.message}`.slice(0, 1000),
      respuesta: err.crudo ? { crudo: err.crudo.slice(0, 20000) } : null,
    })
    return { ok: false, error: mensajeParaUsuario(err) }
  }

  const { lineas, avisos } = construirLineas(resultado.respuesta, catalogo)

  const [generacion] = await db
    .insert(generacionesIa)
    .values({
      companyId,
      texto,
      fuente: "texto",
      modelo: resultado.modelo,
      tokensEntrada: resultado.tokensEntrada,
      tokensSalida: resultado.tokensSalida,
      respuesta: resultado.respuesta,
      error: lineas.length === 0 ? "sin_partidas" : null,
    })
    .returning({ id: generacionesIa.id })

  if (lineas.length === 0) {
    return {
      ok: false,
      error: "No he sacado ninguna partida de ese texto. Prueba a escribir qué hay que hacer y las medidas.",
    }
  }

  const presupuestoId = await insertarPresupuesto(
    companyId,
    {
      clienteId,
      fecha: new Date(),
      titulo: null,
      descripcionObra: null,
      igic: cfg.igicDefault,
      condicionesPago: cfg.condicionesPagoDefault ?? CONDICIONES_POR_DEFECTO,
      // Notas internas (no salen en el PDF): el texto original y lo que no se entendió,
      // a la vista mientras se revisa.
      notas: [
        `Nota original (presupuesto rápido):\n${texto}`,
        avisos.length ? `Avisos de la IA:\n${avisos.map((a) => `- ${a}`).join("\n")}` : null,
      ]
        .filter(Boolean)
        .join("\n\n"),
    },
    lineas.map((l) => ({
      ...l,
      igicLinea: null,
      origen: "ia" as const,
      revisada: false,
    }))
  )

  await db
    .update(generacionesIa)
    .set({ presupuestoId })
    .where(eq(generacionesIa.id, generacion.id))

  revalidatePath("/presupuestos")
  return { ok: true, id: presupuestoId, avisos }
}

function mensajeParaUsuario(err: ErrorIa): string {
  switch (err.codigo) {
    case "cuota":
      return "La IA ha llegado a su límite gratuito por hoy. Inténtalo mañana o haz el presupuesto a mano."
    case "configuracion":
      return "La IA no está configurada en el servidor. Avisa a quien mantiene PresuPro."
    case "respuesta_invalida":
      return "La IA ha respondido algo que no se entiende. Vuelve a intentarlo."
    default:
      return "No se ha podido contactar con la IA. Vuelve a intentarlo en un momento."
  }
}
