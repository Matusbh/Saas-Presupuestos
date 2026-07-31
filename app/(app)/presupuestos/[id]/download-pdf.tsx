"use client"

import dynamic from "next/dynamic"
import { useMemo, useState } from "react"
import { Button } from "@/components/ui/button"
import { PresupuestoPDF, type PdfPresupuestoData } from "./pdf-document"

const PDFDownloadLink = dynamic(
  () => import("@react-pdf/renderer").then((m) => m.PDFDownloadLink),
  { ssr: false, loading: () => <Button disabled>Preparando PDF…</Button> }
)

export function DownloadPDF({ data }: { data: PdfPresupuestoData }) {
  const [ready, setReady] = useState(false)
  const doc = useMemo(() => <PresupuestoPDF data={data} />, [data])

  if (!ready) {
    return (
      <Button variant="outline" onClick={() => setReady(true)}>
        Descargar PDF
      </Button>
    )
  }

  return (
    <PDFDownloadLink document={doc} fileName={`presupuesto-${data.numero}.pdf`}>
      {({ loading }) => (
        <Button disabled={loading}>{loading ? "Generando…" : "Descargar PDF"}</Button>
      )}
    </PDFDownloadLink>
  )
}
