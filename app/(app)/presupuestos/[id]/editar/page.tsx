import { notFound } from "next/navigation"
import { getPresupuestoCompleto } from "@/lib/actions/presupuestos"
import { listClientes } from "@/lib/actions/clientes"
import { PresupuestoForm } from "../../presupuesto-form"

export default async function EditarPresupuestoPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const [data, clientes] = await Promise.all([
    getPresupuestoCompleto(id),
    listClientes(),
  ])
  if (!data) notFound()
  const { presupuesto: p, lineas } = data

  const fechaIso =
    p.fecha instanceof Date ? p.fecha.toISOString().slice(0, 10) : String(p.fecha).slice(0, 10)

  return (
    <div className="grid gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          Editar presupuesto {p.numero}
        </h1>
        <p className="text-muted-foreground text-sm mt-1">
          {p.estado !== "borrador"
            ? "Las nuevas líneas se marcarán como añadidas posteriormente."
            : "Modifica los datos y guarda."}
        </p>
      </div>
      <PresupuestoForm
        clientes={clientes}
        modo="editar"
        presupuestoId={p.id}
        initial={{
          clienteId: p.clienteId,
          fecha: fechaIso,
          titulo: p.titulo ?? "",
          descripcionObra: p.descripcionObra ?? "",
          igic: p.igic,
          condicionesPago: p.condicionesPago,
          notas: p.notas ?? "",
          lineas: lineas.map((l) => ({
            id: l.id,
            descripcion: l.descripcion,
            cantidad: l.cantidad,
            unidad: l.unidad,
            precioUnitario: l.precioUnitario,
            igicLinea: l.igicLinea,
            anadidaPosteriormente: l.anadidaPosteriormente,
            origen: l.origen,
            revisada: l.revisada,
            precioSugerido: l.precioSugerido,
          })),
        }}
      />
    </div>
  )
}
