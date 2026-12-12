import { describe, expect, it } from "vitest"
import {
  calcularTotales,
  lineaSchema,
  presupuestoSchema,
} from "@/lib/validators/presupuesto"

const uuid = "11111111-1111-4111-8111-111111111111"

describe("lineaSchema", () => {
  it("acepta línea válida", () => {
    const res = lineaSchema.safeParse({
      descripcion: "Alicatado",
      cantidad: "12",
      unidad: "m2",
      precioUnitario: "35.00",
      igicLinea: "",
    })
    expect(res.success).toBe(true)
    if (res.success) expect(res.data.igicLinea).toBeNull()
  })

  it("acepta coma como decimal", () => {
    const res = lineaSchema.safeParse({
      descripcion: "X",
      cantidad: "1,5",
      unidad: "m2",
      precioUnitario: "35,50",
      igicLinea: null,
    })
    expect(res.success).toBe(true)
    if (res.success) {
      expect(res.data.cantidad).toBe("1.5")
      expect(res.data.precioUnitario).toBe("35.50")
    }
  })

  it("rechaza descripción vacía", () => {
    const res = lineaSchema.safeParse({
      descripcion: "",
      cantidad: "1",
      unidad: "ud",
      precioUnitario: "1",
      igicLinea: null,
    })
    expect(res.success).toBe(false)
  })

  it("rechaza unidad inválida", () => {
    const res = lineaSchema.safeParse({
      descripcion: "X",
      cantidad: "1",
      unidad: "xx",
      precioUnitario: "1",
      igicLinea: null,
    })
    expect(res.success).toBe(false)
  })
})

describe("presupuestoSchema", () => {
  const base = {
    clienteId: uuid,
    fecha: "2026-07-31",
    titulo: "",
    descripcionObra: "",
    igic: "7",
    condicionesPago: "50/25/25",
    notas: "",
    lineas: [
      {
        descripcion: "X",
        cantidad: "1",
        unidad: "ud",
        precioUnitario: "10",
        igicLinea: null,
      },
    ],
  }

  it("acepta payload válido", () => {
    expect(presupuestoSchema.safeParse(base).success).toBe(true)
  })

  it("rechaza sin líneas", () => {
    const res = presupuestoSchema.safeParse({ ...base, lineas: [] })
    expect(res.success).toBe(false)
  })

  it("rechaza clienteId no UUID", () => {
    const res = presupuestoSchema.safeParse({ ...base, clienteId: "xxx" })
    expect(res.success).toBe(false)
  })
})

describe("calcularTotales", () => {
  it("suma vacía", () => {
    const t = calcularTotales({ igic: "7", lineas: [] })
    expect(t).toEqual({ subtotal: 0, impuesto: 0, total: 0 })
  })

  it("aplica IGIC default", () => {
    const t = calcularTotales({
      igic: "7",
      lineas: [{ cantidad: "10", precioUnitario: "100", igicLinea: null }],
    })
    expect(t.subtotal).toBe(1000)
    expect(t.impuesto).toBe(70)
    expect(t.total).toBe(1070)
  })

  it("override IGIC por línea", () => {
    const t = calcularTotales({
      igic: "7",
      lineas: [
        { cantidad: "10", precioUnitario: "100", igicLinea: "3" },
        { cantidad: "5", precioUnitario: "40", igicLinea: null },
      ],
    })
    expect(t.subtotal).toBe(1200)
    expect(t.impuesto).toBe(30 + 14)
    expect(t.total).toBe(1244)
  })

  it("redondea a 2 decimales", () => {
    const t = calcularTotales({
      igic: "7",
      lineas: [{ cantidad: "3", precioUnitario: "0.335", igicLinea: null }],
    })
    expect(t.subtotal).toBe(1.01)
    expect(Number.isFinite(t.impuesto)).toBe(true)
  })

  it("IGIC 0% no suma impuesto", () => {
    const t = calcularTotales({
      igic: "0",
      lineas: [{ cantidad: "1", precioUnitario: "100", igicLinea: "0" }],
    })
    expect(t.impuesto).toBe(0)
    expect(t.total).toBe(100)
  })
})
