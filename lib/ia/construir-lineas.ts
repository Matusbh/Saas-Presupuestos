import type { RespuestaIa } from "./esquema"

type Unidad = "m2" | "h" | "ud" | "ml" | "m3" | "kg"

export type PartidaCatalogoIa = {
  ref: string // "P1", "P2"… (lo que ve el modelo)
  id: string // UUID real (lo que nunca ve)
  concepto: string
  unidad: Unidad
  precio: string | null
}

export type LineaBorrador = {
  descripcion: string
  cantidad: string
  unidad: Unidad
  precioUnitario: string
  precioSugerido: boolean
}

// Un precio sugerido por encima de esto se considera un disparate del modelo.
const PRECIO_MAX_RAZONABLE = 100_000

/**
 * Asigna referencias cortas al catálogo. Usar "P12" en vez del UUID ahorra tokens y
 * evita que el modelo copie mal un identificador largo. El orden es estable (por
 * concepto) para que el principio del prompt se repita y Gemini pueda cachearlo.
 */
export function prepararCatalogo(
  partidas: { id: string; concepto: string; unidad: Unidad; precio: string | null }[]
): PartidaCatalogoIa[] {
  return [...partidas]
    .sort((a, b) => a.concepto.localeCompare(b.concepto, "es"))
    .map((p, i) => ({ ...p, ref: `P${i + 1}` }))
}

/**
 * Texto del catálogo para el prompt. Sin precios a propósito: el modelo no puede
 * hacer cuentas con lo que no ve. Solo se le dice si una partida NO tiene precio,
 * para que en ese caso sugiera uno.
 */
export function catalogoParaPrompt(catalogo: PartidaCatalogoIa[]): string {
  if (catalogo.length === 0) return "(catálogo vacío)"
  return catalogo
    .map((p) => `${p.ref} | ${p.concepto} | ${p.unidad}${p.precio == null ? " | SIN PRECIO" : ""}`)
    .join("\n")
}

/**
 * Convierte la respuesta (ya validada con Zod) en líneas de presupuesto.
 * Aquí se hacen TODAS las cuentas y decisiones; es código puro y con tests.
 */
export function construirLineas(
  respuesta: RespuestaIa,
  catalogo: PartidaCatalogoIa[]
): { lineas: LineaBorrador[]; avisos: string[] } {
  const porRef = new Map(catalogo.map((p) => [p.ref.toUpperCase(), p]))
  const avisos: string[] = []
  const lineas: LineaBorrador[] = []

  for (const p of respuesta.partidas) {
    // Una referencia inventada se trata como "no está en el catálogo".
    const match = p.ref ? porRef.get(p.ref.trim().toUpperCase()) : undefined
    const descripcion = (match?.concepto ?? p.concepto).trim()
    if (!descripcion) continue

    // La unidad de una partida del catálogo manda sobre la que diga el modelo.
    const unidad = match?.unidad ?? p.unidad

    const { cantidad, aviso } = calcularCantidad(p)
    if (aviso) avisos.push(`${descripcion}: ${aviso}`)

    let precioUnitario: string
    let precioSugerido: boolean
    if (match?.precio != null) {
      precioUnitario = Number(match.precio).toFixed(2)
      precioSugerido = false
    } else if (esPrecioValido(p.precioSugerido)) {
      precioUnitario = p.precioSugerido.toFixed(2)
      precioSugerido = true
    } else {
      precioUnitario = "0.00"
      precioSugerido = true
      avisos.push(`${descripcion}: sin precio, pon el tuyo.`)
    }

    lineas.push({
      descripcion,
      cantidad: redondear(cantidad, 3),
      unidad,
      precioUnitario,
      precioSugerido,
    })
  }

  for (const d of respuesta.dudas) {
    const t = d.trim()
    if (t) avisos.push(`No entendido: ${t}`)
  }

  return { lineas, avisos }
}

/**
 * Cantidad de una partida:
 *  1. Si hay largo y ancho → largo × ancho (así mide la usuaria: suelos y paredes en m²).
 *  2. Si no, la cantidad dicha directamente.
 *  3. Si solo hay largo → ese largo (metros lineales).
 *  4. Si no hay nada usable → 1, con aviso para que lo revise.
 */
export function calcularCantidad(p: {
  cantidad?: number
  largo?: number
  ancho?: number
}): { cantidad: number; aviso?: string } {
  const pos = (n: number | undefined): n is number => typeof n === "number" && Number.isFinite(n) && n > 0
  if (pos(p.largo) && pos(p.ancho)) return { cantidad: p.largo * p.ancho }
  if (pos(p.cantidad)) return { cantidad: p.cantidad }
  if (pos(p.largo)) return { cantidad: p.largo }
  return { cantidad: 1, aviso: "no he entendido la cantidad, he puesto 1." }
}

function esPrecioValido(n: number | undefined): n is number {
  return typeof n === "number" && Number.isFinite(n) && n > 0 && n <= PRECIO_MAX_RAZONABLE
}

function redondear(n: number, decimales: number): string {
  const f = 10 ** decimales
  return String(Math.round(n * f) / f)
}
