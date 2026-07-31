import { z } from "zod"

export const clienteSchema = z.object({
  nombre: z.string().trim().min(1, "Nombre obligatorio").max(200),
  cif: z.string().trim().max(50).optional().or(z.literal("")),
  direccion: z.string().trim().max(300).optional().or(z.literal("")),
  codigoPostal: z.string().trim().max(20).optional().or(z.literal("")),
  ciudad: z.string().trim().max(100).optional().or(z.literal("")),
  provincia: z.string().trim().max(100).optional().or(z.literal("")),
  telefono: z.string().trim().max(50).optional().or(z.literal("")),
  email: z.string().trim().email("Email inválido").optional().or(z.literal("")),
  notas: z.string().trim().max(2000).optional().or(z.literal("")),
})

export type ClienteInput = z.infer<typeof clienteSchema>

export function normalizeCliente(input: ClienteInput) {
  const empty = (v?: string) => (v && v.length > 0 ? v : null)
  return {
    nombre: input.nombre,
    cif: empty(input.cif),
    direccion: empty(input.direccion),
    codigoPostal: empty(input.codigoPostal),
    ciudad: empty(input.ciudad),
    provincia: empty(input.provincia),
    telefono: empty(input.telefono),
    email: empty(input.email),
    notas: empty(input.notas),
  }
}
