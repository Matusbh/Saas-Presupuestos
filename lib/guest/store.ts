"use client"

import { create } from "zustand"
import { persist, createJSONStorage } from "zustand/middleware"

const TTL_MS = 60 * 60 * 1000 // 1 hora

export type Unidad = "m2" | "h" | "ud" | "ml" | "m3" | "kg"
export type Estado = "borrador" | "enviado" | "aceptado" | "rechazado"

export type GuestCliente = {
  id: string
  nombre: string
  cif: string | null
  direccion: string | null
  codigoPostal: string | null
  ciudad: string | null
  provincia: string | null
  telefono: string | null
  email: string | null
  notas: string | null
  createdAt: string
  updatedAt: string
}

export type GuestLinea = {
  id: string
  descripcion: string
  cantidad: string
  unidad: Unidad
  precioUnitario: string
  igicLinea: string | null
  anadidaPosteriormente: boolean
  fechaAnadida: string | null
}

export type GuestPresupuesto = {
  id: string
  numero: string
  anio: number
  clienteId: string
  fecha: string
  titulo: string | null
  descripcionObra: string | null
  estado: Estado
  igic: string
  condicionesPago: string
  notas: string | null
  lineas: GuestLinea[]
  createdAt: string
  updatedAt: string
}

export type GuestEmpresa = {
  nombre: string
  cif: string | null
  direccion: string | null
  codigoPostal: string | null
  ciudad: string | null
  provincia: string | null
  telefono: string | null
  email: string | null
  iban: string | null
}

export type GuestSettings = {
  precioM2Default: string | null
  precioHoraDefault: string | null
  igicDefault: string
  condicionesPagoDefault: string
}

type GuestState = {
  createdAt: number
  empresa: GuestEmpresa
  settings: GuestSettings
  clientes: GuestCliente[]
  presupuestos: GuestPresupuesto[]
  contadores: Record<string, number>
  isExpired: () => boolean
  reset: () => void
  setEmpresa: (e: GuestEmpresa) => void
  setSettings: (s: GuestSettings) => void
  crearCliente: (c: Omit<GuestCliente, "id" | "createdAt" | "updatedAt">) => string
  actualizarCliente: (id: string, patch: Partial<GuestCliente>) => void
  borrarCliente: (id: string) => { ok: boolean; error?: string }
  crearPresupuesto: (
    p: {
      clienteId: string
      fecha: string
      titulo: string
      descripcionObra: string
      igic: string
      condicionesPago: string
      notas: string
      lineas: {
        descripcion: string
        cantidad: string
        unidad: Unidad
        precioUnitario: string
        igicLinea: string | null
      }[]
    }
  ) => string
  actualizarPresupuesto: (
    id: string,
    p: {
      clienteId: string
      fecha: string
      titulo: string
      descripcionObra: string
      igic: string
      condicionesPago: string
      notas: string
      lineas: {
        id?: string
        descripcion: string
        cantidad: string
        unidad: Unidad
        precioUnitario: string
        igicLinea: string | null
      }[]
    }
  ) => void
  cambiarEstado: (id: string, estado: Estado) => void
  borrarPresupuesto: (id: string) => void
}

const uid = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2)

function seed(): Omit<GuestState, keyof GuestActions> {
  const now = new Date().toISOString()
  const c1: GuestCliente = {
    id: uid(),
    nombre: "María López (demo)",
    cif: "12345678A",
    direccion: "C/ Ejemplo 12",
    codigoPostal: "38001",
    ciudad: "Santa Cruz de Tenerife",
    provincia: "Santa Cruz de Tenerife",
    telefono: "+34 600 111 222",
    email: "maria@example.com",
    notas: null,
    createdAt: now,
    updatedAt: now,
  }
  const c2: GuestCliente = {
    id: uid(),
    nombre: "Constructora Ejemplo SL (demo)",
    cif: "B12345678",
    direccion: "Av. Marítima 45",
    codigoPostal: "35001",
    ciudad: "Las Palmas de Gran Canaria",
    provincia: "Las Palmas",
    telefono: "+34 928 000 000",
    email: "info@constructora.example",
    notas: null,
    createdAt: now,
    updatedAt: now,
  }
  const anio = new Date().getFullYear()
  const p1: GuestPresupuesto = {
    id: uid(),
    numero: `${anio}-001`,
    anio,
    clienteId: c1.id,
    fecha: now,
    titulo: "Reforma cocina",
    descripcionObra: "Sustitución de suelo, alicatado y muebles bajos.",
    estado: "borrador",
    igic: "7.00",
    condicionesPago:
      "Forma de pago: 50% al inicio del trabajo, 25% a mitad de obra, 25% restante a la finalización.",
    notas: null,
    createdAt: now,
    updatedAt: now,
    lineas: [
      {
        id: uid(),
        descripcion: "Retirada de suelo antiguo",
        cantidad: "12",
        unidad: "m2",
        precioUnitario: "15.00",
        igicLinea: null,
        anadidaPosteriormente: false,
        fechaAnadida: null,
      },
      {
        id: uid(),
        descripcion: "Colocación de porcelánico",
        cantidad: "12",
        unidad: "m2",
        precioUnitario: "45.00",
        igicLinea: null,
        anadidaPosteriormente: false,
        fechaAnadida: null,
      },
      {
        id: uid(),
        descripcion: "Muebles bajos + encimera",
        cantidad: "1",
        unidad: "ud",
        precioUnitario: "1800.00",
        igicLinea: null,
        anadidaPosteriormente: false,
        fechaAnadida: null,
      },
    ],
  }
  return {
    createdAt: Date.now(),
    empresa: {
      nombre: "Empresa Demo",
      cif: null,
      direccion: null,
      codigoPostal: null,
      ciudad: null,
      provincia: null,
      telefono: null,
      email: null,
      iban: null,
    },
    settings: {
      precioM2Default: "35.00",
      precioHoraDefault: "25.00",
      igicDefault: "7.00",
      condicionesPagoDefault:
        "Forma de pago: 50% al inicio del trabajo, 25% a mitad de obra, 25% restante a la finalización.",
    },
    clientes: [c1, c2],
    presupuestos: [p1],
    contadores: { [String(anio)]: 1 },
  }
}

type GuestActions = Pick<
  GuestState,
  | "isExpired"
  | "reset"
  | "setEmpresa"
  | "setSettings"
  | "crearCliente"
  | "actualizarCliente"
  | "borrarCliente"
  | "crearPresupuesto"
  | "actualizarPresupuesto"
  | "cambiarEstado"
  | "borrarPresupuesto"
>

export const useGuestStore = create<GuestState>()(
  persist(
    (set, get) => ({
      ...seed(),

      isExpired: () => Date.now() - get().createdAt > TTL_MS,
      reset: () => set(seed()),

      setEmpresa: (empresa) => set({ empresa }),
      setSettings: (settings) => set({ settings }),

      crearCliente: (c) => {
        const id = uid()
        const now = new Date().toISOString()
        set((s) => ({
          clientes: [{ id, createdAt: now, updatedAt: now, ...c }, ...s.clientes],
        }))
        return id
      },
      actualizarCliente: (id, patch) => {
        const now = new Date().toISOString()
        set((s) => ({
          clientes: s.clientes.map((c) =>
            c.id === id ? { ...c, ...patch, updatedAt: now } : c
          ),
        }))
      },
      borrarCliente: (id) => {
        const state = get()
        const enUso = state.presupuestos.some((p) => p.clienteId === id)
        if (enUso) return { ok: false, error: "Cliente con presupuestos asociados" }
        set((s) => ({ clientes: s.clientes.filter((c) => c.id !== id) }))
        return { ok: true }
      },

      crearPresupuesto: (input) => {
        const id = uid()
        const now = new Date().toISOString()
        const fecha = new Date(input.fecha)
        const anio = fecha.getFullYear()
        const state = get()
        const n = (state.contadores[String(anio)] ?? 0) + 1
        const numero = `${anio}-${String(n).padStart(3, "0")}`
        const nuevo: GuestPresupuesto = {
          id,
          numero,
          anio,
          clienteId: input.clienteId,
          fecha: fecha.toISOString(),
          titulo: input.titulo || null,
          descripcionObra: input.descripcionObra || null,
          estado: "borrador",
          igic: input.igic,
          condicionesPago: input.condicionesPago,
          notas: input.notas || null,
          createdAt: now,
          updatedAt: now,
          lineas: input.lineas.map((l) => ({
            id: uid(),
            descripcion: l.descripcion,
            cantidad: l.cantidad,
            unidad: l.unidad,
            precioUnitario: l.precioUnitario,
            igicLinea: l.igicLinea,
            anadidaPosteriormente: false,
            fechaAnadida: null,
          })),
        }
        set((s) => ({
          presupuestos: [nuevo, ...s.presupuestos],
          contadores: { ...s.contadores, [String(anio)]: n },
        }))
        return id
      },

      actualizarPresupuesto: (id, input) => {
        const now = new Date().toISOString()
        set((s) => ({
          presupuestos: s.presupuestos.map((p) => {
            if (p.id !== id) return p
            const yaEnviado = p.estado !== "borrador"
            const existingMap = new Map(p.lineas.map((l) => [l.id, l]))
            const nuevas: GuestLinea[] = input.lineas.map((l) => {
              if (l.id && existingMap.has(l.id)) {
                const prev = existingMap.get(l.id)!
                return {
                  ...prev,
                  descripcion: l.descripcion,
                  cantidad: l.cantidad,
                  unidad: l.unidad,
                  precioUnitario: l.precioUnitario,
                  igicLinea: l.igicLinea,
                }
              }
              return {
                id: uid(),
                descripcion: l.descripcion,
                cantidad: l.cantidad,
                unidad: l.unidad,
                precioUnitario: l.precioUnitario,
                igicLinea: l.igicLinea,
                anadidaPosteriormente: yaEnviado,
                fechaAnadida: yaEnviado ? now : null,
              }
            })
            return {
              ...p,
              clienteId: input.clienteId,
              fecha: new Date(input.fecha).toISOString(),
              titulo: input.titulo || null,
              descripcionObra: input.descripcionObra || null,
              igic: input.igic,
              condicionesPago: input.condicionesPago,
              notas: input.notas || null,
              lineas: nuevas,
              updatedAt: now,
            }
          }),
        }))
      },

      cambiarEstado: (id, estado) => {
        set((s) => ({
          presupuestos: s.presupuestos.map((p) =>
            p.id === id ? { ...p, estado, updatedAt: new Date().toISOString() } : p
          ),
        }))
      },

      borrarPresupuesto: (id) => {
        set((s) => ({ presupuestos: s.presupuestos.filter((p) => p.id !== id) }))
      },
    }),
    {
      name: "presupro-guest-v1",
      storage: createJSONStorage(() => localStorage),
      onRehydrateStorage: () => (state) => {
        if (state?.isExpired()) state.reset()
      },
    }
  )
)

export function expiresAtLabel(createdAt: number) {
  const exp = new Date(createdAt + TTL_MS)
  return exp.toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" })
}
