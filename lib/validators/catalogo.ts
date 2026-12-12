import { z } from "zod"
import { unidadEnumSchema } from "./presupuesto"

// Precio del catálogo: vacío = "sin precio guardado" (null). Acepta coma decimal.
const precioOpcional = z.preprocess(
  (v) => {
    if (v == null) return null
    if (typeof v !== "string") return v
    const t = v.replace(",", ".").trim()
    return t === "" ? null : t
  },
  z
    .string()
    .regex(/^\d+(\.\d{1,2})?$/, "Precio inválido (ej: 25 o 25,50)")
    .nullable()
)

export const partidaCatalogoSchema = z.object({
  concepto: z.string().trim().min(1, "Concepto obligatorio").max(200),
  unidad: unidadEnumSchema,
  precio: precioOpcional,
})

export type PartidaCatalogoInput = z.input<typeof partidaCatalogoSchema>
