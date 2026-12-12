import { describe, it, expect } from "vitest"
import { partidaCatalogoSchema } from "@/lib/validators/catalogo"
import { borradorIaInputSchema, MAX_TEXTO_IA } from "@/lib/ia/esquema"

describe("partidaCatalogoSchema", () => {
  it("acepta coma decimal y la normaliza", () => {
    const r = partidaCatalogoSchema.parse({ concepto: " Solado ", unidad: "m2", precio: "32,5" })
    expect(r).toEqual({ concepto: "Solado", unidad: "m2", precio: "32.5" })
  })
  it("precio vacío = sin precio (null)", () => {
    expect(partidaCatalogoSchema.parse({ concepto: "Plato", unidad: "ud", precio: "  " }).precio).toBeNull()
  })
  it("rechaza precios negativos, con letras o con 3 decimales", () => {
    for (const precio of ["-3", "abc", "1.234"]) {
      expect(partidaCatalogoSchema.safeParse({ concepto: "x", unidad: "ud", precio }).success).toBe(false)
    }
  })
  it("rechaza unidades fuera del enum y concepto vacío", () => {
    expect(partidaCatalogoSchema.safeParse({ concepto: "x", unidad: "metros", precio: "1" }).success).toBe(false)
    expect(partidaCatalogoSchema.safeParse({ concepto: " ", unidad: "ud", precio: "1" }).success).toBe(false)
  })
})

describe("borradorIaInputSchema", () => {
  const clienteId = "3f2b8c1e-9a4d-4e7b-8c2a-1d5e6f7a8b9c"
  it("acepta un texto normal", () => {
    expect(borradorIaInputSchema.safeParse({ clienteId, texto: "baño de 6 m², quitar alicatado" }).success).toBe(true)
  })
  it("rechaza textos demasiado cortos o largos (techo de coste)", () => {
    expect(borradorIaInputSchema.safeParse({ clienteId, texto: "baño" }).success).toBe(false)
    expect(borradorIaInputSchema.safeParse({ clienteId, texto: "a".repeat(MAX_TEXTO_IA + 1) }).success).toBe(false)
  })
  it("rechaza un cliente que no es un UUID", () => {
    expect(borradorIaInputSchema.safeParse({ clienteId: "1", texto: "baño de 6 m²" }).success).toBe(false)
  })
})
