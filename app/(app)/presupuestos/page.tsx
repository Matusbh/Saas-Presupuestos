import Link from "next/link"
import { listPresupuestos } from "@/lib/actions/presupuestos"
import { buttonVariants } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { cn } from "@/lib/utils"
import { estadoBadgeVariant, estadoLabel, formatDate } from "@/lib/format"

export default async function PresupuestosPage() {
  const data = await listPresupuestos()

  return (
    <div className="grid gap-6">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Presupuestos</h1>
          <p className="text-muted-foreground text-sm mt-1">
            Todos los presupuestos generados, ordenados por fecha.
          </p>
        </div>
        <Link href="/presupuestos/nuevo" className={cn(buttonVariants({ variant: "default" }))}>
          Nuevo presupuesto
        </Link>
      </div>

      {data.length === 0 ? (
        <div className="border rounded-lg p-8 text-center text-muted-foreground">
          Aún no hay presupuestos. Crea el primero.
        </div>
      ) : (
        <div className="border rounded-lg overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Número</TableHead>
                <TableHead>Cliente</TableHead>
                <TableHead className="hidden md:table-cell">Título</TableHead>
                <TableHead className="hidden sm:table-cell">Fecha</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead className="text-right">Ver</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.map((p) => (
                <TableRow key={p.id}>
                  <TableCell className="font-mono text-sm">{p.numero}</TableCell>
                  <TableCell className="font-medium">
                    <div>{p.clienteNombre}</div>
                    <div className="text-xs text-muted-foreground md:hidden">
                      {p.titulo ?? "—"}
                    </div>
                  </TableCell>
                  <TableCell className="hidden md:table-cell text-muted-foreground">
                    {p.titulo ?? "—"}
                  </TableCell>
                  <TableCell className="hidden sm:table-cell text-muted-foreground">
                    {formatDate(p.fecha)}
                  </TableCell>
                  <TableCell>
                    <Badge variant={estadoBadgeVariant(p.estado)}>{estadoLabel(p.estado)}</Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Link
                      href={`/presupuestos/${p.id}`}
                      className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}
                    >
                      Abrir
                    </Link>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  )
}
