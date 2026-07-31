import { describe, expect, it } from "vitest"
import { formatearNumero } from "@/lib/numeracion-format"

describe("formatearNumero", () => {
  it("padding 3 dígitos", () => {
    expect(formatearNumero(2026, 1)).toBe("2026-001")
    expect(formatearNumero(2026, 42)).toBe("2026-042")
    expect(formatearNumero(2026, 999)).toBe("2026-999")
  })

  it("mantiene número > 3 dígitos sin truncar", () => {
    expect(formatearNumero(2026, 1234)).toBe("2026-1234")
  })

  it("año arbitrario", () => {
    expect(formatearNumero(1999, 5)).toBe("1999-005")
  })
})
