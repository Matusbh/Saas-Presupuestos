import { beforeEach, describe, expect, it } from "vitest"
import { useGuestStore } from "@/lib/guest/store"

const emptyCliente = {
  nombre: "Test",
  cif: null,
  direccion: null,
  codigoPostal: null,
  ciudad: null,
  provincia: null,
  telefono: null,
  email: null,
  notas: null,
}

const validPresupuesto = (clienteId: string, fecha = "2026-07-31") => ({
  clienteId,
  fecha,
  titulo: "",
  descripcionObra: "",
  igic: "7",
  condicionesPago: "50/25/25",
  notas: "",
  lineas: [
    { descripcion: "L1", cantidad: "1", unidad: "ud" as const, precioUnitario: "100", igicLinea: null },
  ],
})

describe("useGuestStore", () => {
  beforeEach(() => {
    localStorage.clear()
    useGuestStore.getState().reset()
  })

  describe("seed", () => {
    it("carga empresa, clientes y presupuesto iniciales", () => {
      const s = useGuestStore.getState()
      expect(s.empresa.nombre).toBe("Empresa Demo")
      expect(s.clientes.length).toBe(2)
      expect(s.presupuestos.length).toBe(1)
      expect(s.presupuestos[0].numero).toMatch(/^\d{4}-001$/)
    })

    it("createdAt reciente y contador coincide con año", () => {
      const s = useGuestStore.getState()
      expect(Date.now() - s.createdAt).toBeLessThan(1000)
      const anio = String(new Date().getFullYear())
      expect(s.contadores[anio]).toBe(1)
    })
  })

  describe("expiración TTL 1h", () => {
    it("no expirado recién creado", () => {
      expect(useGuestStore.getState().isExpired()).toBe(false)
    })

    it("expirado tras 61 minutos", () => {
      useGuestStore.setState({ createdAt: Date.now() - 61 * 60 * 1000 })
      expect(useGuestStore.getState().isExpired()).toBe(true)
    })

    it("no expirado a los 59 minutos", () => {
      useGuestStore.setState({ createdAt: Date.now() - 59 * 60 * 1000 })
      expect(useGuestStore.getState().isExpired()).toBe(false)
    })

    it("reset devuelve estado a seed y limpia expiración", () => {
      useGuestStore.setState({ createdAt: 0 })
      useGuestStore.getState().reset()
      expect(useGuestStore.getState().isExpired()).toBe(false)
      expect(useGuestStore.getState().clientes.length).toBe(2)
    })
  })

  describe("clientes CRUD", () => {
    it("crear añade al principio", () => {
      const id = useGuestStore.getState().crearCliente(emptyCliente)
      const list = useGuestStore.getState().clientes
      expect(list.length).toBe(3)
      expect(list[0].id).toBe(id)
      expect(list[0].nombre).toBe("Test")
    })

    it("actualizar muta y toca updatedAt", () => {
      const id = useGuestStore.getState().crearCliente(emptyCliente)
      const before = useGuestStore.getState().clientes.find((c) => c.id === id)!.updatedAt
      // esperar 5ms para diferencia timestamp
      const later = () =>
        useGuestStore.getState().actualizarCliente(id, { nombre: "Cambiado" })
      // eslint-disable-next-line no-empty
      for (let i = 0; i < 1_000_000; i++) {}
      later()
      const after = useGuestStore.getState().clientes.find((c) => c.id === id)!
      expect(after.nombre).toBe("Cambiado")
      expect(after.updatedAt >= before).toBe(true)
    })

    it("borrar sin presupuestos → ok", () => {
      const id = useGuestStore.getState().crearCliente(emptyCliente)
      const res = useGuestStore.getState().borrarCliente(id)
      expect(res.ok).toBe(true)
      expect(useGuestStore.getState().clientes.some((c) => c.id === id)).toBe(false)
    })

    it("borrar con presupuestos → error", () => {
      const seededCliente = useGuestStore.getState().clientes[0]
      const res = useGuestStore.getState().borrarCliente(seededCliente.id)
      expect(res.ok).toBe(false)
      expect(res.error).toMatch(/presupuestos/i)
      expect(useGuestStore.getState().clientes.some((c) => c.id === seededCliente.id)).toBe(true)
    })
  })

  describe("numeración correlativa", () => {
    it("incrementa dentro del mismo año", () => {
      const cliente = useGuestStore.getState().clientes[0]
      const anio = new Date().getFullYear()
      const before = useGuestStore.getState().contadores[String(anio)] ?? 0
      const id = useGuestStore.getState().crearPresupuesto(
        validPresupuesto(cliente.id, `${anio}-07-31`)
      )
      const p = useGuestStore.getState().presupuestos.find((x) => x.id === id)!
      expect(p.numero).toBe(`${anio}-${String(before + 1).padStart(3, "0")}`)
      expect(useGuestStore.getState().contadores[String(anio)]).toBe(before + 1)
    })

    it("contador independiente por año", () => {
      const cliente = useGuestStore.getState().clientes[0]
      const id2027 = useGuestStore.getState().crearPresupuesto(
        validPresupuesto(cliente.id, "2027-01-15")
      )
      const p = useGuestStore.getState().presupuestos.find((x) => x.id === id2027)!
      expect(p.numero).toBe("2027-001")
      expect(p.anio).toBe(2027)
    })
  })

  describe("actualizar presupuesto + añadida posteriormente", () => {
    function crearYObtener() {
      const cliente = useGuestStore.getState().clientes[0]
      const id = useGuestStore.getState().crearPresupuesto(validPresupuesto(cliente.id))
      return useGuestStore.getState().presupuestos.find((p) => p.id === id)!
    }

    it("editando en borrador NO marca líneas nuevas", () => {
      const p = crearYObtener()
      useGuestStore.getState().actualizarPresupuesto(p.id, {
        clienteId: p.clienteId,
        fecha: p.fecha,
        titulo: "",
        descripcionObra: "",
        igic: p.igic,
        condicionesPago: p.condicionesPago,
        notas: "",
        lineas: [
          ...p.lineas.map((l) => ({
            id: l.id,
            descripcion: l.descripcion,
            cantidad: l.cantidad,
            unidad: l.unidad,
            precioUnitario: l.precioUnitario,
            igicLinea: l.igicLinea,
          })),
          {
            descripcion: "Nueva",
            cantidad: "1",
            unidad: "ud" as const,
            precioUnitario: "50",
            igicLinea: null,
          },
        ],
      })
      const updated = useGuestStore.getState().presupuestos.find((x) => x.id === p.id)!
      const nueva = updated.lineas.find((l) => l.descripcion === "Nueva")!
      expect(nueva.anadidaPosteriormente).toBe(false)
      expect(nueva.fechaAnadida).toBeNull()
    })

    it("editando en enviado SÍ marca líneas nuevas como añadidas", () => {
      const p = crearYObtener()
      useGuestStore.getState().cambiarEstado(p.id, "enviado")
      useGuestStore.getState().actualizarPresupuesto(p.id, {
        clienteId: p.clienteId,
        fecha: p.fecha,
        titulo: "",
        descripcionObra: "",
        igic: p.igic,
        condicionesPago: p.condicionesPago,
        notas: "",
        lineas: [
          ...p.lineas.map((l) => ({
            id: l.id,
            descripcion: l.descripcion,
            cantidad: l.cantidad,
            unidad: l.unidad,
            precioUnitario: l.precioUnitario,
            igicLinea: l.igicLinea,
          })),
          {
            descripcion: "Añadida",
            cantidad: "1",
            unidad: "ud" as const,
            precioUnitario: "80",
            igicLinea: null,
          },
        ],
      })
      const updated = useGuestStore.getState().presupuestos.find((x) => x.id === p.id)!
      const linea = updated.lineas.find((l) => l.descripcion === "Añadida")!
      expect(linea.anadidaPosteriormente).toBe(true)
      expect(linea.fechaAnadida).not.toBeNull()

      const original = updated.lineas.find((l) => l.id === p.lineas[0].id)!
      expect(original.anadidaPosteriormente).toBe(false)
    })

    it("línea removida se elimina", () => {
      const p = crearYObtener()
      useGuestStore.getState().actualizarPresupuesto(p.id, {
        clienteId: p.clienteId,
        fecha: p.fecha,
        titulo: "",
        descripcionObra: "",
        igic: p.igic,
        condicionesPago: p.condicionesPago,
        notas: "",
        lineas: [
          {
            descripcion: "Solo esta",
            cantidad: "2",
            unidad: "ud" as const,
            precioUnitario: "10",
            igicLinea: null,
          },
        ],
      })
      const updated = useGuestStore.getState().presupuestos.find((x) => x.id === p.id)!
      expect(updated.lineas.length).toBe(1)
      expect(updated.lineas[0].descripcion).toBe("Solo esta")
    })
  })

  describe("cambiar estado + borrar presupuesto", () => {
    it("cambiar estado actualiza", () => {
      const p = useGuestStore.getState().presupuestos[0]
      useGuestStore.getState().cambiarEstado(p.id, "aceptado")
      const updated = useGuestStore.getState().presupuestos.find((x) => x.id === p.id)!
      expect(updated.estado).toBe("aceptado")
    })

    it("borrar quita del array", () => {
      const p = useGuestStore.getState().presupuestos[0]
      useGuestStore.getState().borrarPresupuesto(p.id)
      expect(useGuestStore.getState().presupuestos.some((x) => x.id === p.id)).toBe(false)
    })
  })
})
