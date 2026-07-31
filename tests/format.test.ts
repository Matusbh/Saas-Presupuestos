import { describe, expect, it } from "vitest"
import {
  estadoBadgeVariant,
  estadoLabel,
  formatCantidad,
  formatDate,
  formatEUR,
  unidadLabel,
} from "@/lib/format"

describe("formatEUR", () => {
  it("null/undefined → em dash", () => {
    expect(formatEUR(null)).toBe("—")
    expect(formatEUR(undefined)).toBe("—")
  })
  it("acepta número y string", () => {
    expect(formatEUR(1000)).toMatch(/1[. \s]?000,00\s?€/)
    expect(formatEUR("35.5")).toMatch(/35,50\s?€/)
  })
})

describe("formatDate", () => {
  it("null → em dash", () => {
    expect(formatDate(null)).toBe("—")
  })
  it("formato dd/mm/yyyy", () => {
    expect(formatDate("2026-07-31")).toBe("31/07/2026")
  })
  it("acepta Date", () => {
    expect(formatDate(new Date("2026-01-05T00:00:00Z"))).toMatch(/05\/01\/2026/)
  })
})

describe("formatCantidad", () => {
  it("hasta 3 decimales", () => {
    expect(formatCantidad("12.5")).toBe("12,5")
    expect(formatCantidad(1000)).toBe("1000")
  })
})

describe("unidadLabel", () => {
  it("m2 → m²", () => {
    expect(unidadLabel("m2")).toBe("m²")
    expect(unidadLabel("m3")).toBe("m³")
    expect(unidadLabel("h")).toBe("h")
    expect(unidadLabel("desconocida")).toBe("desconocida")
  })
})

describe("estadoLabel", () => {
  it("mapea todos los estados", () => {
    expect(estadoLabel("borrador")).toBe("Borrador")
    expect(estadoLabel("enviado")).toBe("Enviado")
    expect(estadoLabel("aceptado")).toBe("Aceptado")
    expect(estadoLabel("rechazado")).toBe("Rechazado")
  })
})

describe("estadoBadgeVariant", () => {
  it("variantes por estado", () => {
    expect(estadoBadgeVariant("aceptado")).toBe("default")
    expect(estadoBadgeVariant("rechazado")).toBe("destructive")
    expect(estadoBadgeVariant("enviado")).toBe("secondary")
    expect(estadoBadgeVariant("borrador")).toBe("outline")
  })
})
