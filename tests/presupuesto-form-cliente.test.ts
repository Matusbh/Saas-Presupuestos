import { describe, it, expect, vi, afterEach } from "vitest"
import { createElement } from "react"
import { createRoot, type Root } from "react-dom/client"
import { act } from "react"
import type { Cliente } from "@/lib/db"

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), back: vi.fn() }) }))
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }))
vi.mock("@/lib/actions/presupuestos", () => ({
  crearPresupuesto: vi.fn(),
  actualizarPresupuesto: vi.fn(),
}))

import { PresupuestoForm } from "@/app/(app)/presupuestos/presupuesto-form"

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const CLIENTE_ID = "3f2b8c1e-9a4d-4e7b-8c2a-1d5e6f7a8b9c"

const clientes = [
  { id: "11111111-1111-4111-8111-111111111111", nombre: "Ana Pérez" },
  { id: CLIENTE_ID, nombre: "Reformas López" },
] as Cliente[]

function initial(clienteId: string) {
  return {
    clienteId,
    fecha: "2026-12-12",
    titulo: "",
    descripcionObra: "",
    igic: "7.00",
    condicionesPago: "50% al inicio",
    notas: "",
    lineas: [
      { descripcion: "", cantidad: "1", unidad: "ud" as const, precioUnitario: "0", igicLinea: null },
    ],
  }
}

let root: Root | null = null
let container: HTMLDivElement | null = null

async function render(clienteId: string) {
  container = document.createElement("div")
  document.body.appendChild(container)
  root = createRoot(container)
  await act(async () => {
    root!.render(createElement(PresupuestoForm, { clientes, modo: "editar", initial: initial(clienteId) }))
  })
  return container.querySelector("#cliente")!
}

afterEach(() => {
  act(() => root?.unmount())
  container?.remove()
  root = null
  container = null
})

describe("PresupuestoForm — desplegable de clientes", () => {
  it("muestra el nombre del cliente seleccionado, no su ID, sin abrir el desplegable", async () => {
    const trigger = await render(CLIENTE_ID)
    expect(trigger.textContent).toContain("Reformas López")
    expect(trigger.textContent).not.toContain(CLIENTE_ID)
  })

  it("muestra el texto de ayuda cuando aún no hay cliente elegido", async () => {
    const trigger = await render("")
    expect(trigger.textContent).toContain("Selecciona cliente")
  })
})
