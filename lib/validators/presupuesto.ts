import { z } from "zod"

const decimal = z
  .preprocess(
    (v) => (typeof v === "string" ? v.replace(",", ".").trim() : v),
    z.string().regex(/^-?\d+(\.\d+)?$/, "Número inválido")
  )

export const unidadEnumSchema = z.enum(["m2", "h", "ud", "ml", "m3", "kg"])
export const estadoEnumSchema = z.enum(["borrador", "enviado", "aceptado", "rechazado"])

export const lineaSchema = z.object({
  id: z.string().optional(),
  descripcion: z.string().trim().min(1, "Descripción obligatoria").max(500),
  cantidad: decimal,
  unidad: unidadEnumSchema,
  precioUnitario: decimal,
  igicLinea: z.preprocess(
    (v) => (typeof v === "string" && v.trim() === "" ? null : v),
    decimal.nullable()
  ),
  // Revisión de líneas propuestas por la IA. El servidor decide qué valores acepta:
  // el origen de una línea nunca lo manda el navegador.
  revisada: z.boolean().optional(),
  precioSugerido: z.boolean().optional(),
  guardarEnCatalogo: z.boolean().optional(),
})

export type LineaInput = z.infer<typeof lineaSchema>

export const presupuestoSchema = z.object({
  clienteId: z.string().uuid("Selecciona un cliente"),
  fecha: z.string().min(1, "Fecha obligatoria"),
  titulo: z.string().trim().max(200).optional().or(z.literal("")),
  descripcionObra: z.string().trim().max(2000).optional().or(z.literal("")),
  igic: decimal,
  condicionesPago: z.string().trim().min(1).max(2000),
  notas: z.string().trim().max(2000).optional().or(z.literal("")),
  lineas: z.array(lineaSchema).min(1, "Añade al menos una línea"),
})

export type PresupuestoInput = z.infer<typeof presupuestoSchema>

export function calcularTotales(input: {
  igic: string
  lineas: { cantidad: string; precioUnitario: string; igicLinea: string | null }[]
}) {
  const igicDefault = Number(input.igic)
  let subtotal = 0
  let impuesto = 0
  for (const l of input.lineas) {
    const linea = Number(l.cantidad) * Number(l.precioUnitario)
    const pct = l.igicLinea != null ? Number(l.igicLinea) : igicDefault
    subtotal += linea
    impuesto += (linea * pct) / 100
  }
  const total = subtotal + impuesto
  return {
    subtotal: round2(subtotal),
    impuesto: round2(impuesto),
    total: round2(total),
  }
}

function round2(n: number) {
  return Math.round(n * 100) / 100
}
