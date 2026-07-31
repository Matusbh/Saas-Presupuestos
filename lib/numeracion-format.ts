export function formatearNumero(anio: number, n: number) {
  return `${anio}-${String(n).padStart(3, "0")}`
}
