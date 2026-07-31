import { describe, expect, it } from "vitest"
import { clienteSchema, normalizeCliente } from "@/lib/validators/cliente"

describe("clienteSchema", () => {
  it("acepta mínimo con solo nombre", () => {
    const res = clienteSchema.safeParse({ nombre: "María" })
    expect(res.success).toBe(true)
  })

  it("rechaza nombre vacío", () => {
    const res = clienteSchema.safeParse({ nombre: "" })
    expect(res.success).toBe(false)
    if (!res.success) {
      expect(res.error.flatten().fieldErrors.nombre?.[0]).toMatch(/obligatorio/i)
    }
  })

  it("acepta email vacío como opcional", () => {
    const res = clienteSchema.safeParse({ nombre: "X", email: "" })
    expect(res.success).toBe(true)
  })

  it("rechaza email inválido", () => {
    const res = clienteSchema.safeParse({ nombre: "X", email: "no-es-email" })
    expect(res.success).toBe(false)
  })

  it("normaliza strings vacíos a null", () => {
    const input = {
      nombre: "María",
      cif: "",
      direccion: "  ",
      ciudad: "Tenerife",
      email: "",
    }
    const parsed = clienteSchema.parse(input)
    const norm = normalizeCliente(parsed)
    expect(norm.cif).toBeNull()
    expect(norm.email).toBeNull()
    expect(norm.ciudad).toBe("Tenerife")
    expect(norm.nombre).toBe("María")
  })
})
