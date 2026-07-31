const eur = new Intl.NumberFormat("es-ES", {
  style: "currency",
  currency: "EUR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

const dateFmt = new Intl.DateTimeFormat("es-ES", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
})

const number3 = new Intl.NumberFormat("es-ES", {
  minimumFractionDigits: 0,
  maximumFractionDigits: 3,
})

export const formatEUR = (n: number | string | null | undefined) =>
  n == null ? "—" : eur.format(typeof n === "string" ? Number(n) : n)

export const formatDate = (d: Date | string | null | undefined) =>
  d == null ? "—" : dateFmt.format(typeof d === "string" ? new Date(d) : d)

export const formatCantidad = (n: number | string) =>
  number3.format(typeof n === "string" ? Number(n) : n)

export const unidadLabel = (u: string) => {
  const map: Record<string, string> = { m2: "m²", h: "h", ud: "ud", ml: "ml", m3: "m³", kg: "kg" }
  return map[u] ?? u
}

export const estadoLabel = (e: string) => {
  const map: Record<string, string> = {
    borrador: "Borrador",
    enviado: "Enviado",
    aceptado: "Aceptado",
    rechazado: "Rechazado",
  }
  return map[e] ?? e
}

export const estadoBadgeVariant = (e: string): "default" | "secondary" | "outline" | "destructive" => {
  if (e === "aceptado") return "default"
  if (e === "rechazado") return "destructive"
  if (e === "enviado") return "secondary"
  return "outline"
}
