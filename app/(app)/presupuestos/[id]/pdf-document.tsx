"use client"

import { Document, Page, Text, View, StyleSheet } from "@react-pdf/renderer"

type Linea = {
  descripcion: string
  cantidad: string
  unidad: string
  precioUnitario: string
  igicLinea: string | null
  anadidaPosteriormente: boolean
  fechaAnadida: Date | string | null
}

export type PdfPresupuestoData = {
  numero: string
  fecha: string
  titulo: string | null
  descripcionObra: string | null
  igic: string
  condicionesPago: string
  empresa: {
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
  cliente: {
    nombre: string
    cif: string | null
    direccion: string | null
    codigoPostal: string | null
    ciudad: string | null
    provincia: string | null
    telefono: string | null
    email: string | null
  }
  lineas: Linea[]
  totales: { subtotal: number; impuesto: number; total: number }
}

const s = StyleSheet.create({
  page: { padding: 36, fontSize: 10, fontFamily: "Helvetica", color: "#111" },
  h1: { fontSize: 18, fontWeight: 700, marginBottom: 2 },
  small: { fontSize: 9, color: "#555" },
  section: { marginTop: 14 },
  row: { flexDirection: "row" },
  col: { flex: 1 },
  label: { fontSize: 8, textTransform: "uppercase", color: "#666", marginBottom: 2 },
  headerBox: {
    marginTop: 12,
    padding: 10,
    borderRadius: 4,
    backgroundColor: "#f5f5f5",
    flexDirection: "row",
    gap: 20,
  },
  tableHeader: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "#ccc",
    paddingBottom: 4,
    marginBottom: 4,
    fontWeight: 700,
  },
  tableRow: {
    flexDirection: "row",
    borderBottomWidth: 0.5,
    borderBottomColor: "#eee",
    paddingVertical: 4,
  },
  cellDesc: { flex: 4, paddingRight: 4 },
  cellRight: { flex: 1, textAlign: "right" },
  cellCenter: { flex: 1, textAlign: "center" },
  totales: {
    marginTop: 12,
    marginLeft: "auto",
    width: 220,
    padding: 10,
    borderRadius: 4,
    backgroundColor: "#fafafa",
  },
  totalRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: 2 },
  totalBold: { fontWeight: 700, fontSize: 12 },
  cond: {
    marginTop: 16,
    padding: 10,
    borderRadius: 4,
    backgroundColor: "#f5f5f5",
  },
  destacado: { color: "#a16207", fontWeight: 700, marginTop: 12, marginBottom: 4 },
  footer: {
    position: "absolute",
    bottom: 24,
    left: 36,
    right: 36,
    borderTopWidth: 0.5,
    borderTopColor: "#ddd",
    paddingTop: 6,
    fontSize: 8,
    color: "#888",
    textAlign: "center",
  },
})

const eur = new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR" })
const num3 = new Intl.NumberFormat("es-ES", { maximumFractionDigits: 3 })
const dateFmt = new Intl.DateTimeFormat("es-ES", { day: "2-digit", month: "2-digit", year: "numeric" })
const unidad = (u: string) => ({ m2: "m²", h: "h", ud: "ud", ml: "ml", m3: "m³", kg: "kg" }[u] ?? u)

function joinAddress(x: { direccion: string | null; codigoPostal: string | null; ciudad: string | null; provincia: string | null }) {
  return [x.direccion, x.codigoPostal, x.ciudad, x.provincia].filter(Boolean).join(", ")
}

export function PresupuestoPDF({ data }: { data: PdfPresupuestoData }) {
  const normales = data.lineas.filter((l) => !l.anadidaPosteriormente)
  const anadidas = data.lineas.filter((l) => l.anadidaPosteriormente)

  return (
    <Document title={`Presupuesto ${data.numero}`}>
      <Page size="A4" style={s.page}>
        <View style={s.row}>
          <View style={s.col}>
            <Text style={s.h1}>Presupuesto {data.numero}</Text>
            <Text style={s.small}>Fecha: {dateFmt.format(new Date(data.fecha))}</Text>
            {data.titulo && <Text style={{ marginTop: 4 }}>{data.titulo}</Text>}
          </View>
        </View>

        <View style={s.headerBox}>
          <View style={s.col}>
            <Text style={s.label}>De</Text>
            <Text style={{ fontWeight: 700 }}>{data.empresa.nombre}</Text>
            {data.empresa.cif && <Text style={s.small}>CIF: {data.empresa.cif}</Text>}
            {joinAddress(data.empresa) && <Text style={s.small}>{joinAddress(data.empresa)}</Text>}
            {data.empresa.telefono && <Text style={s.small}>Tel: {data.empresa.telefono}</Text>}
            {data.empresa.email && <Text style={s.small}>{data.empresa.email}</Text>}
          </View>
          <View style={s.col}>
            <Text style={s.label}>Para</Text>
            <Text style={{ fontWeight: 700 }}>{data.cliente.nombre}</Text>
            {data.cliente.cif && <Text style={s.small}>CIF: {data.cliente.cif}</Text>}
            {joinAddress(data.cliente) && <Text style={s.small}>{joinAddress(data.cliente)}</Text>}
            {data.cliente.telefono && <Text style={s.small}>Tel: {data.cliente.telefono}</Text>}
            {data.cliente.email && <Text style={s.small}>{data.cliente.email}</Text>}
          </View>
        </View>

        {data.descripcionObra && (
          <View style={s.section}>
            <Text style={s.label}>Descripción de la obra</Text>
            <Text>{data.descripcionObra}</Text>
          </View>
        )}

        <View style={s.section}>
          <View style={s.tableHeader}>
            <Text style={s.cellDesc}>Descripción</Text>
            <Text style={s.cellRight}>Cant.</Text>
            <Text style={s.cellCenter}>Ud</Text>
            <Text style={s.cellRight}>Precio</Text>
            <Text style={s.cellRight}>Importe</Text>
          </View>
          {normales.map((l, i) => {
            const importe = Number(l.cantidad) * Number(l.precioUnitario)
            return (
              <View key={i} style={s.tableRow}>
                <Text style={s.cellDesc}>{l.descripcion}</Text>
                <Text style={s.cellRight}>{num3.format(Number(l.cantidad))}</Text>
                <Text style={s.cellCenter}>{unidad(l.unidad)}</Text>
                <Text style={s.cellRight}>{eur.format(Number(l.precioUnitario))}</Text>
                <Text style={s.cellRight}>{eur.format(importe)}</Text>
              </View>
            )
          })}
        </View>

        {anadidas.length > 0 && (
          <View style={s.section} wrap={false}>
            <Text style={s.destacado}>Añadidos posteriormente</Text>
            <View style={s.tableHeader}>
              <Text style={s.cellDesc}>Descripción</Text>
              <Text style={s.cellRight}>Cant.</Text>
              <Text style={s.cellCenter}>Ud</Text>
              <Text style={s.cellRight}>Precio</Text>
              <Text style={s.cellRight}>Importe</Text>
            </View>
            {anadidas.map((l, i) => {
              const importe = Number(l.cantidad) * Number(l.precioUnitario)
              return (
                <View key={i} style={s.tableRow}>
                  <View style={s.cellDesc}>
                    <Text>{l.descripcion}</Text>
                    {l.fechaAnadida && (
                      <Text style={s.small}>
                        Añadida: {dateFmt.format(new Date(l.fechaAnadida))}
                      </Text>
                    )}
                  </View>
                  <Text style={s.cellRight}>{num3.format(Number(l.cantidad))}</Text>
                  <Text style={s.cellCenter}>{unidad(l.unidad)}</Text>
                  <Text style={s.cellRight}>{eur.format(Number(l.precioUnitario))}</Text>
                  <Text style={s.cellRight}>{eur.format(importe)}</Text>
                </View>
              )
            })}
          </View>
        )}

        <View style={s.totales}>
          <View style={s.totalRow}>
            <Text>Subtotal</Text>
            <Text>{eur.format(data.totales.subtotal)}</Text>
          </View>
          <View style={s.totalRow}>
            <Text>IGIC ({data.igic}%)</Text>
            <Text>{eur.format(data.totales.impuesto)}</Text>
          </View>
          <View style={[s.totalRow, s.totalBold]}>
            <Text>Total</Text>
            <Text>{eur.format(data.totales.total)}</Text>
          </View>
        </View>

        <View style={s.cond}>
          <Text style={s.label}>Condiciones de pago</Text>
          <Text>{data.condicionesPago}</Text>
        </View>

        {data.empresa.iban && (
          <View style={{ marginTop: 8 }}>
            <Text style={s.small}>Ingresos: {data.empresa.iban}</Text>
          </View>
        )}

        <Text style={s.footer} fixed>
          {data.empresa.nombre} · Presupuesto {data.numero}
        </Text>
      </Page>
    </Document>
  )
}
