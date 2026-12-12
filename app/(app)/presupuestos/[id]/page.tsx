import { notFound } from "next/navigation"
import Link from "next/link"
import { getPresupuestoCompleto } from "@/lib/actions/presupuestos"
import { getAjustes } from "@/lib/actions/ajustes"
import { calcularTotales } from "@/lib/validators/presupuesto"
import { Badge } from "@/components/ui/badge"
import { buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  estadoBadgeVariant,
  estadoLabel,
  formatCantidad,
  formatDate,
  formatEUR,
  unidadLabel,
} from "@/lib/format"
import { PresupuestoAcciones } from "./acciones"
import { DownloadPDF } from "./download-pdf"

export default async function VerPresupuestoPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const data = await getPresupuestoCompleto(id)
  if (!data) notFound()

  const { presupuesto: p, cliente, lineas } = data
  const { company } = await getAjustes()

  const pendientesIa = lineas.filter((l) => l.origen === "ia" && !l.revisada).length
  const normales = lineas.filter((l) => !l.anadidaPosteriormente)
  const anadidas = lineas.filter((l) => l.anadidaPosteriormente)

  const totales = calcularTotales({
    igic: p.igic,
    lineas: lineas.map((l) => ({
      cantidad: l.cantidad,
      precioUnitario: l.precioUnitario,
      igicLinea: l.igicLinea,
    })),
  })

  return (
    <div className="grid gap-6">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-semibold tracking-tight">Presupuesto {p.numero}</h1>
            <Badge variant={estadoBadgeVariant(p.estado)}>{estadoLabel(p.estado)}</Badge>
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            {p.titulo ?? "Sin título"} · {formatDate(p.fecha)}
          </p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Link
            href={`/presupuestos/${p.id}/editar`}
            className={cn(buttonVariants({ variant: "outline" }))}
          >
            Editar
          </Link>
          {pendientesIa > 0 ? (
            <Link
              href={`/presupuestos/${p.id}/editar`}
              className={cn(buttonVariants({ variant: "default" }))}
            >
              Revisar líneas de la IA ({pendientesIa})
            </Link>
          ) : (
          <DownloadPDF
            data={{
              numero: p.numero,
              fecha: (p.fecha instanceof Date ? p.fecha : new Date(p.fecha)).toISOString(),
              titulo: p.titulo,
              descripcionObra: p.descripcionObra,
              igic: p.igic,
              condicionesPago: p.condicionesPago,
              empresa: {
                nombre: company?.nombre ?? "",
                cif: company?.cif ?? null,
                direccion: company?.direccion ?? null,
                codigoPostal: company?.codigoPostal ?? null,
                ciudad: company?.ciudad ?? null,
                provincia: company?.provincia ?? null,
                telefono: company?.telefono ?? null,
                email: company?.email ?? null,
                iban: company?.iban ?? null,
              },
              cliente: {
                nombre: cliente?.nombre ?? "",
                cif: cliente?.cif ?? null,
                direccion: cliente?.direccion ?? null,
                codigoPostal: cliente?.codigoPostal ?? null,
                ciudad: cliente?.ciudad ?? null,
                provincia: cliente?.provincia ?? null,
                telefono: cliente?.telefono ?? null,
                email: cliente?.email ?? null,
              },
              lineas: lineas.map((l) => ({
                descripcion: l.descripcion,
                cantidad: l.cantidad,
                unidad: l.unidad,
                precioUnitario: l.precioUnitario,
                igicLinea: l.igicLinea,
                anadidaPosteriormente: l.anadidaPosteriormente,
                fechaAnadida: l.fechaAnadida,
              })),
              totales,
            }}
          />
          )}
          <PresupuestoAcciones id={p.id} estado={p.estado} />
        </div>
      </div>

      {pendientesIa > 0 && (
        <div
          role="status"
          className="rounded-lg border-2 border-amber-500/60 bg-amber-50 dark:bg-amber-950/30 px-4 py-3 text-amber-900 dark:text-amber-200"
        >
          <p className="font-medium">
            Borrador hecho con IA:{" "}
            {pendientesIa === 1 ? "falta 1 línea por revisar." : `faltan ${pendientesIa} líneas por revisar.`}
          </p>
          <p className="text-sm mt-0.5">
            El PDF y el envío se desbloquean cuando todas estén marcadas como correctas.
          </p>
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2 rounded-lg border p-4 bg-muted/20">
        <div>
          <p className="text-xs uppercase text-muted-foreground tracking-wide">De</p>
          <p className="font-semibold">{company?.nombre ?? "—"}</p>
          {company?.cif && <p className="text-sm text-muted-foreground">CIF: {company.cif}</p>}
          {company?.direccion && (
            <p className="text-sm text-muted-foreground">
              {[company.direccion, company.codigoPostal, company.ciudad, company.provincia]
                .filter(Boolean)
                .join(", ")}
            </p>
          )}
          {company?.telefono && (
            <p className="text-sm text-muted-foreground">Tel: {company.telefono}</p>
          )}
          {company?.email && (
            <p className="text-sm text-muted-foreground">Email: {company.email}</p>
          )}
        </div>
        <div>
          <p className="text-xs uppercase text-muted-foreground tracking-wide">Para</p>
          <p className="font-semibold">{cliente?.nombre ?? "—"}</p>
          {cliente?.cif && <p className="text-sm text-muted-foreground">CIF: {cliente.cif}</p>}
          {cliente?.direccion && (
            <p className="text-sm text-muted-foreground">
              {[cliente.direccion, cliente.codigoPostal, cliente.ciudad, cliente.provincia]
                .filter(Boolean)
                .join(", ")}
            </p>
          )}
          {cliente?.telefono && (
            <p className="text-sm text-muted-foreground">Tel: {cliente.telefono}</p>
          )}
          {cliente?.email && (
            <p className="text-sm text-muted-foreground">Email: {cliente.email}</p>
          )}
        </div>
      </div>

      {p.descripcionObra && (
        <div className="text-sm">
          <p className="text-xs uppercase text-muted-foreground tracking-wide mb-1">
            Descripción de la obra
          </p>
          <p className="whitespace-pre-wrap">{p.descripcionObra}</p>
        </div>
      )}

      <TablaLineas titulo="Líneas" lineas={normales} />

      {anadidas.length > 0 && (
        <TablaLineas titulo="Añadidos posteriormente" lineas={anadidas} destacado />
      )}

      <div className="ml-auto w-full max-w-sm rounded-lg border p-4">
        <div className="grid gap-1 text-sm">
          <Row label="Subtotal" value={totales.subtotal} />
          <Row label={`IGIC (${p.igic}%)`} value={totales.impuesto} />
          <div className="border-t mt-1 pt-2">
            <Row label="Total" value={totales.total} strong />
          </div>
        </div>
      </div>

      <div className="rounded-lg border p-4 bg-muted/20">
        <p className="text-xs uppercase text-muted-foreground tracking-wide mb-1">
          Condiciones de pago
        </p>
        <p className="text-sm whitespace-pre-wrap">{p.condicionesPago}</p>
      </div>

      {p.notas && (
        <div className="text-sm">
          <p className="text-xs uppercase text-muted-foreground tracking-wide mb-1">
            Notas internas
          </p>
          <p className="whitespace-pre-wrap text-muted-foreground">{p.notas}</p>
        </div>
      )}
    </div>
  )
}

function TablaLineas({
  titulo,
  lineas,
  destacado,
}: {
  titulo: string
  lineas: Array<{
    id: string
    descripcion: string
    cantidad: string
    unidad: string
    precioUnitario: string
    igicLinea: string | null
    fechaAnadida: Date | null
  }>
  destacado?: boolean
}) {
  return (
    <div>
      <h2
        className={
          "text-lg font-medium mb-2 " +
          (destacado ? "text-amber-700 dark:text-amber-400" : "")
        }
      >
        {titulo}
      </h2>
      <div className={"border rounded-lg overflow-x-auto " + (destacado ? "border-amber-500/40" : "")}>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Descripción</TableHead>
              <TableHead className="text-right">Cantidad</TableHead>
              <TableHead>Unidad</TableHead>
              <TableHead className="text-right">Precio</TableHead>
              <TableHead className="text-right">Importe</TableHead>
              {destacado && <TableHead>Añadida</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {lineas.map((l) => {
              const importe = Number(l.cantidad) * Number(l.precioUnitario)
              return (
                <TableRow key={l.id}>
                  <TableCell>{l.descripcion}</TableCell>
                  <TableCell className="text-right">{formatCantidad(l.cantidad)}</TableCell>
                  <TableCell>{unidadLabel(l.unidad)}</TableCell>
                  <TableCell className="text-right">{formatEUR(l.precioUnitario)}</TableCell>
                  <TableCell className="text-right font-medium">{formatEUR(importe)}</TableCell>
                  {destacado && (
                    <TableCell className="text-xs text-muted-foreground">
                      {formatDate(l.fechaAnadida)}
                    </TableCell>
                  )}
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}

function Row({ label, value, strong }: { label: string; value: number; strong?: boolean }) {
  return (
    <div className={"flex justify-between " + (strong ? "font-semibold text-base" : "")}>
      <span className="text-muted-foreground">{label}</span>
      <span>{formatEUR(value)}</span>
    </div>
  )
}
