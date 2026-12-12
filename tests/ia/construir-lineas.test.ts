import { describe, it, expect } from "vitest"
import {
  calcularCantidad,
  catalogoParaPrompt,
  construirLineas,
  prepararCatalogo,
} from "@/lib/ia/construir-lineas"

const catalogo = prepararCatalogo([
  { id: "uuid-solado", concepto: "Solado cerámico", unidad: "m2", precio: "32.50" },
  { id: "uuid-alicatado", concepto: "Alicatado de paredes", unidad: "m2", precio: "28" },
  { id: "uuid-plato", concepto: "Cambio de plato de ducha", unidad: "ud", precio: null },
])
// Orden alfabético: P1 Alicatado, P2 Cambio de plato, P3 Solado
const ref = (concepto: string) => catalogo.find((p) => p.concepto === concepto)!.ref

describe("prepararCatalogo / catalogoParaPrompt", () => {
  it("asigna referencias cortas en orden estable", () => {
    expect(catalogo.map((p) => p.ref)).toEqual(["P1", "P2", "P3"])
    expect(ref("Alicatado de paredes")).toBe("P1")
  })

  it("no manda precios al modelo, solo marca los que faltan", () => {
    const texto = catalogoParaPrompt(catalogo)
    expect(texto).not.toContain("32")
    expect(texto).not.toContain("28")
    expect(texto).toContain("P2 | Cambio de plato de ducha | ud | SIN PRECIO")
    expect(texto).not.toContain("uuid-")
  })
})

describe("calcularCantidad", () => {
  it("largo × ancho cuando hay medidas", () => {
    expect(calcularCantidad({ largo: 2.4, ancho: 1.8 }).cantidad).toBeCloseTo(4.32)
  })
  it("cantidad directa si no hay medidas", () => {
    expect(calcularCantidad({ cantidad: 6 })).toEqual({ cantidad: 6 })
  })
  it("solo largo → metros lineales", () => {
    expect(calcularCantidad({ largo: 3.5 })).toEqual({ cantidad: 3.5 })
  })
  it("sin datos o con negativos → 1 con aviso", () => {
    expect(calcularCantidad({}).aviso).toBeDefined()
    expect(calcularCantidad({ cantidad: -2, largo: 0 })).toMatchObject({ cantidad: 1 })
  })
})

describe("construirLineas", () => {
  it("usa concepto, unidad y precio del catálogo, no los del modelo", () => {
    const { lineas } = construirLineas(
      {
        partidas: [{ ref: ref("Solado cerámico"), concepto: "poner suelo", unidad: "ud", cantidad: 6 }],
        dudas: [],
      },
      catalogo
    )
    expect(lineas[0]).toEqual({
      descripcion: "Solado cerámico",
      cantidad: "6",
      unidad: "m2",
      precioUnitario: "32.50",
      precioSugerido: false,
    })
  })

  it("ignora un precio sugerido si la partida ya tiene precio guardado", () => {
    const { lineas } = construirLineas(
      { partidas: [{ ref: "P1", concepto: "x", unidad: "m2", cantidad: 1, precioSugerido: 1 }], dudas: [] },
      catalogo
    )
    expect(lineas[0]).toMatchObject({ precioUnitario: "28.00", precioSugerido: false })
  })

  it("partida del catálogo sin precio → precio sugerido marcado", () => {
    const { lineas } = construirLineas(
      { partidas: [{ ref: "P2", concepto: "plato", unidad: "ud", cantidad: 1, precioSugerido: 180 }], dudas: [] },
      catalogo
    )
    expect(lineas[0]).toMatchObject({ descripcion: "Cambio de plato de ducha", precioUnitario: "180.00", precioSugerido: true })
  })

  it("partida que no existe → concepto del modelo y precio sugerido marcado", () => {
    const { lineas } = construirLineas(
      { partidas: [{ concepto: "Quitar bañera", unidad: "ud", cantidad: 1, precioSugerido: 90 }], dudas: [] },
      catalogo
    )
    expect(lineas[0]).toMatchObject({ descripcion: "Quitar bañera", unidad: "ud", precioUnitario: "90.00", precioSugerido: true })
  })

  it("referencia inventada → se trata como partida nueva", () => {
    const { lineas } = construirLineas(
      { partidas: [{ ref: "P99", concepto: "Pintar techo", unidad: "m2", cantidad: 10 }], dudas: [] },
      catalogo
    )
    expect(lineas[0]).toMatchObject({ descripcion: "Pintar techo", precioSugerido: true, precioUnitario: "0.00" })
  })

  it("precio sugerido absurdo o negativo → 0 marcado y aviso", () => {
    const { lineas, avisos } = construirLineas(
      {
        partidas: [
          { concepto: "A", unidad: "ud", cantidad: 1, precioSugerido: -5 },
          { concepto: "B", unidad: "ud", cantidad: 1, precioSugerido: 10_000_000 },
        ],
        dudas: [],
      },
      catalogo
    )
    expect(lineas.map((l) => l.precioUnitario)).toEqual(["0.00", "0.00"])
    expect(avisos).toHaveLength(2)
  })

  it("calcula la superficie con las medidas y redondea a 3 decimales", () => {
    const { lineas } = construirLineas(
      { partidas: [{ ref: "P1", concepto: "x", unidad: "m2", largo: 2.4, ancho: 1.8 }], dudas: [] },
      catalogo
    )
    expect(lineas[0].cantidad).toBe("4.32")
  })

  it("convierte las dudas del modelo en avisos y descarta conceptos vacíos", () => {
    const { lineas, avisos } = construirLineas(
      { partidas: [{ concepto: "   ", unidad: "ud" }], dudas: ["lo de la ventana"] },
      catalogo
    )
    expect(lineas).toHaveLength(0)
    expect(avisos).toContain("No entendido: lo de la ventana")
  })
})
