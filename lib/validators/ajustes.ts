import { z } from "zod"

const emptyToNull = (v: unknown) => (typeof v === "string" && v.trim() === "" ? null : v)

const decimalString = z
  .preprocess(
    (v) => (typeof v === "string" ? v.replace(",", ".").trim() : v),
    z.string().regex(/^-?\d+(\.\d+)?$/, "Número inválido")
  )

export const companySchema = z.object({
  nombre: z.string().trim().min(1, "Nombre obligatorio").max(200),
  cif: z.string().trim().max(50).optional().or(z.literal("")),
  direccion: z.string().trim().max(300).optional().or(z.literal("")),
  codigoPostal: z.string().trim().max(20).optional().or(z.literal("")),
  ciudad: z.string().trim().max(100).optional().or(z.literal("")),
  provincia: z.string().trim().max(100).optional().or(z.literal("")),
  telefono: z.string().trim().max(50).optional().or(z.literal("")),
  email: z.string().trim().email("Email inválido").optional().or(z.literal("")),
  iban: z.string().trim().max(50).optional().or(z.literal("")),
})

export type CompanyInput = z.infer<typeof companySchema>

export function normalizeCompany(input: CompanyInput) {
  const e = (v?: string) => (v && v.length > 0 ? v : null)
  return {
    nombre: input.nombre,
    cif: e(input.cif),
    direccion: e(input.direccion),
    codigoPostal: e(input.codigoPostal),
    ciudad: e(input.ciudad),
    provincia: e(input.provincia),
    telefono: e(input.telefono),
    email: e(input.email),
    iban: e(input.iban),
  }
}

export const settingsSchema = z.object({
  precioM2Default: z.preprocess(emptyToNull, decimalString.nullable()),
  precioHoraDefault: z.preprocess(emptyToNull, decimalString.nullable()),
  igicDefault: decimalString,
  condicionesPagoDefault: z.string().trim().min(1, "Condiciones obligatorias").max(2000),
})

export type SettingsInput = z.infer<typeof settingsSchema>
