import { describe, expect, it } from "vitest"
import { companySchema, normalizeCompany, settingsSchema } from "@/lib/validators/ajustes"

describe("companySchema", () => {
  it("acepta con solo nombre", () => {
    const res = companySchema.safeParse({ nombre: "Jaro Reformas" })
    expect(res.success).toBe(true)
  })

  it("normaliza vacíos a null", () => {
    const parsed = companySchema.parse({ nombre: "X", cif: "", iban: "ES12" })
    const norm = normalizeCompany(parsed)
    expect(norm.cif).toBeNull()
    expect(norm.iban).toBe("ES12")
  })

  it("rechaza email inválido", () => {
    const res = companySchema.safeParse({ nombre: "X", email: "no" })
    expect(res.success).toBe(false)
  })
})

describe("settingsSchema", () => {
  it("acepta precios null y IGIC requerido", () => {
    const res = settingsSchema.safeParse({
      precioM2Default: "",
      precioHoraDefault: "",
      igicDefault: "7.00",
      condicionesPagoDefault: "Pago 50/25/25",
    })
    expect(res.success).toBe(true)
    if (res.success) {
      expect(res.data.precioM2Default).toBeNull()
      expect(res.data.precioHoraDefault).toBeNull()
      expect(res.data.igicDefault).toBe("7.00")
    }
  })

  it("acepta coma como separador decimal", () => {
    const res = settingsSchema.safeParse({
      precioM2Default: "35,50",
      precioHoraDefault: "25,00",
      igicDefault: "7,00",
      condicionesPagoDefault: "X",
    })
    expect(res.success).toBe(true)
    if (res.success) {
      expect(res.data.precioM2Default).toBe("35.50")
      expect(res.data.igicDefault).toBe("7.00")
    }
  })

  it("rechaza IGIC no numérico", () => {
    const res = settingsSchema.safeParse({
      precioM2Default: "",
      precioHoraDefault: "",
      igicDefault: "abc",
      condicionesPagoDefault: "X",
    })
    expect(res.success).toBe(false)
  })

  it("rechaza condiciones vacías", () => {
    const res = settingsSchema.safeParse({
      precioM2Default: "",
      precioHoraDefault: "",
      igicDefault: "7",
      condicionesPagoDefault: "",
    })
    expect(res.success).toBe(false)
  })
})
