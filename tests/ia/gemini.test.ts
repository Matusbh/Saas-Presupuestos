import { describe, it, expect, vi, beforeEach, afterEach } from "vitest"

// `server-only` lanza un error fuera de un entorno de servidor de React: en tests se neutraliza.
vi.mock("server-only", () => ({}))

// Simulamos el SDK: mismo ApiError y ThinkingLevel reales, pero GoogleGenAI falso.
const generateContent = vi.fn()
vi.mock("@google/genai", async (importOriginal) => {
  const real = await importOriginal<typeof import("@google/genai")>()
  return {
    ...real,
    GoogleGenAI: class {
      models = { generateContent }
    },
  }
})

import { ApiError } from "@google/genai"
import { extraerPartidas, ErrorIa, MODELO_POR_DEFECTO } from "@/lib/ia/gemini"

const args = { texto: "baño de 6 m2, quitar alicatado", catalogoTexto: "P1 | Alicatado | m2" }

function respuestaGemini(text: string | undefined, usage = { promptTokenCount: 900, candidatesTokenCount: 120, thoughtsTokenCount: 30 }) {
  return { text, usageMetadata: usage }
}

beforeEach(() => {
  generateContent.mockReset()
  vi.stubEnv("GEMINI_API_KEY", "clave-de-test")
  vi.stubEnv("GEMINI_MODEL", "")
})
afterEach(() => vi.unstubAllEnvs())

describe("extraerPartidas", () => {
  it("devuelve la respuesta validada, el modelo y los tokens", async () => {
    generateContent.mockResolvedValue(
      respuestaGemini(
        JSON.stringify({
          partidas: [{ ref: "P1", concepto: "Quitar alicatado", unidad: "m2", cantidad: 6 }],
          dudas: [],
        })
      )
    )
    const r = await extraerPartidas(args)
    expect(r.respuesta.partidas).toHaveLength(1)
    expect(r.respuesta.partidas[0]).toMatchObject({ ref: "P1", unidad: "m2", cantidad: 6 })
    expect(r.modelo).toBe(MODELO_POR_DEFECTO)
    expect(r.tokensEntrada).toBe(900)
    expect(r.tokensSalida).toBe(150) // respuesta + razonamiento
  })

  it("pide salida JSON con esquema y pone la nota del usuario al final del prompt", async () => {
    generateContent.mockResolvedValue(respuestaGemini('{"partidas":[],"dudas":[]}'))
    await extraerPartidas(args)
    const llamada = generateContent.mock.calls[0][0]
    expect(llamada.config.responseMimeType).toBe("application/json")
    expect(llamada.config.responseJsonSchema.properties.partidas).toBeDefined()
    expect(llamada.config.responseJsonSchema.$schema).toBeUndefined()
    // Gemini da 400 ("too many states") con límites de tamaño: esos solo los aplica Zod.
    const enviado = JSON.stringify(llamada.config.responseJsonSchema)
    expect(enviado).not.toMatch(/maxItems|maxLength|minLength/)
    expect(enviado).toContain('"enum"')
    expect(llamada.contents.indexOf("CATÁLOGO")).toBeLessThan(llamada.contents.indexOf(args.texto))
  })

  it("usa el modelo de GEMINI_MODEL si está definido", async () => {
    vi.stubEnv("GEMINI_MODEL", "gemini-3.1-flash-lite")
    generateContent.mockResolvedValue(respuestaGemini('{"partidas":[],"dudas":[]}'))
    const r = await extraerPartidas(args)
    expect(generateContent.mock.calls[0][0].model).toBe("gemini-3.1-flash-lite")
    expect(r.modelo).toBe("gemini-3.1-flash-lite")
  })

  it("rechaza una unidad que no está en el enum", async () => {
    generateContent.mockResolvedValue(
      respuestaGemini(
        JSON.stringify({ partidas: [{ concepto: "Solado", unidad: "metros", cantidad: 6 }], dudas: [] })
      )
    )
    await expect(extraerPartidas(args)).rejects.toMatchObject({ codigo: "respuesta_invalida" })
  })

  it("rechaza un tipo incorrecto (cantidad como texto)", async () => {
    generateContent.mockResolvedValue(
      respuestaGemini(
        JSON.stringify({ partidas: [{ concepto: "Solado", unidad: "m2", cantidad: "seis" }], dudas: [] })
      )
    )
    await expect(extraerPartidas(args)).rejects.toMatchObject({ codigo: "respuesta_invalida" })
  })

  it("rechaza más de 40 partidas", async () => {
    const partidas = Array.from({ length: 41 }, () => ({ concepto: "x", unidad: "ud" }))
    generateContent.mockResolvedValue(respuestaGemini(JSON.stringify({ partidas, dudas: [] })))
    await expect(extraerPartidas(args)).rejects.toMatchObject({ codigo: "respuesta_invalida" })
  })

  it("rechaza un JSON roto y guarda el texto crudo para depurar", async () => {
    generateContent.mockResolvedValue(respuestaGemini('{"partidas": [ '))
    const err = await extraerPartidas(args).catch((e) => e)
    expect(err).toBeInstanceOf(ErrorIa)
    expect(err.codigo).toBe("respuesta_invalida")
    expect(err.crudo).toBe('{"partidas": [ ')
  })

  it("rechaza una respuesta vacía", async () => {
    generateContent.mockResolvedValue(respuestaGemini(undefined))
    await expect(extraerPartidas(args)).rejects.toMatchObject({ codigo: "respuesta_invalida" })
  })

  it("ignora campos de más que invente el modelo (por ejemplo un total)", async () => {
    generateContent.mockResolvedValue(
      respuestaGemini(
        JSON.stringify({
          partidas: [{ concepto: "Solado", unidad: "m2", cantidad: 6, total: 999 }],
          dudas: [],
          totalPresupuesto: 5000,
        })
      )
    )
    const r = await extraerPartidas(args)
    expect(r.respuesta.partidas[0]).not.toHaveProperty("total")
    expect(r.respuesta).not.toHaveProperty("totalPresupuesto")
  })

  it("traduce un 429 del proveedor a error de cuota", async () => {
    generateContent.mockRejectedValue(new ApiError({ message: "quota", status: 429 }))
    await expect(extraerPartidas(args)).rejects.toMatchObject({ codigo: "cuota" })
  })

  it("traduce otros fallos del proveedor", async () => {
    generateContent.mockRejectedValue(new ApiError({ message: "boom", status: 500 }))
    await expect(extraerPartidas(args)).rejects.toMatchObject({ codigo: "proveedor" })
  })

  it("no llama al proveedor si falta la clave", async () => {
    vi.stubEnv("GEMINI_API_KEY", "")
    await expect(extraerPartidas(args)).rejects.toMatchObject({ codigo: "configuracion" })
    expect(generateContent).not.toHaveBeenCalled()
  })
})
