import { z } from "zod"
import { unidadEnumSchema } from "@/lib/validators/presupuesto"

/**
 * Lo que la IA tiene que devolver. Es la ÚNICA fuente de verdad del formato:
 *  1. Se convierte a JSON Schema y se manda a Gemini (salida estructurada): el modelo
 *     queda obligado a responder con esta forma.
 *  2. Al volver, la misma definición valida la respuesta con Zod. La API puede fallar
 *     o ignorar alguna restricción, así que nunca nos fiamos solo de ella.
 *
 * A propósito, aquí solo hay forma (tipos, enum, opcionales, máximos de lista).
 * Las reglas de negocio (cantidades > 0, referencias que existan, precios razonables)
 * se comprueban después en código puro: construir-lineas.ts.
 *
 * No hay campo de importe ni de total: la IA no hace cuentas.
 */
export const partidaIaSchema = z.object({
  ref: z
    .string()
    .optional()
    .describe(
      "Referencia de la partida del catálogo que corresponde (ej: 'P3'). Omítela si ninguna encaja."
    ),
  concepto: z
    .string()
    .min(1)
    .max(200)
    .describe("Concepto breve en español, como se escribiría en un presupuesto de reformas."),
  unidad: unidadEnumSchema.describe(
    "Unidad: m2 (superficie), ml (metro lineal), m3, ud (unidad), h (hora), kg."
  ),
  cantidad: z
    .number()
    .optional()
    .describe("Cantidad dicha directamente (ej: 'baño de 6 m²' → 6; 'dos puertas' → 2)."),
  largo: z.number().optional().describe("Largo en metros, si se dieron medidas."),
  ancho: z
    .number()
    .optional()
    .describe("Ancho (o alto, en paredes) en metros, si se dieron medidas."),
  precioSugerido: z
    .number()
    .optional()
    .describe(
      "SOLO si la partida no está en el catálogo o aparece como SIN PRECIO: precio unitario orientativo en euros, sin impuestos."
    ),
})

export const respuestaIaSchema = z.object({
  partidas: z.array(partidaIaSchema).max(40),
  dudas: z
    .array(z.string().max(300))
    .max(10)
    .describe("Frases del texto que no has sabido convertir en una partida. Lista vacía si no hay."),
})

export type PartidaIa = z.infer<typeof partidaIaSchema>
export type RespuestaIa = z.infer<typeof respuestaIaSchema>

/**
 * JSON Schema para `responseJsonSchema` de Gemini, derivado del de Zod.
 * Gemini rechaza (400 "too many states") los esquemas con límites de tamaño en listas
 * anidadas, así que al modelo solo le mandamos la forma: tipos, enum, obligatorios y
 * descripciones. Los límites (máx. 40 partidas, longitudes…) los aplica Zod al volver.
 */
const RESTRICCIONES_SOLO_ZOD = new Set(["$schema", "maxItems", "minItems", "maxLength", "minLength"])

export function respuestaIaJsonSchema() {
  return quitarRestricciones(z.toJSONSchema(respuestaIaSchema)) as Record<string, unknown>
}

function quitarRestricciones(nodo: unknown): unknown {
  if (Array.isArray(nodo)) return nodo.map(quitarRestricciones)
  if (nodo && typeof nodo === "object") {
    return Object.fromEntries(
      Object.entries(nodo)
        .filter(([k]) => !RESTRICCIONES_SOLO_ZOD.has(k))
        .map(([k, v]) => [k, quitarRestricciones(v)])
    )
  }
  return nodo
}

/** Entrada del usuario: lo que escribe en "Presupuesto rápido". */
export const MAX_TEXTO_IA = 2000

export const borradorIaInputSchema = z.object({
  clienteId: z.string().uuid("Elige un cliente"),
  texto: z
    .string()
    .trim()
    .min(10, "Escribe un poco más: qué hay que hacer y medidas")
    .max(MAX_TEXTO_IA, `Máximo ${MAX_TEXTO_IA} caracteres`),
})

export type BorradorIaInput = z.infer<typeof borradorIaInputSchema>
