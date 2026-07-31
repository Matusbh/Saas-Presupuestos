import { listClientes } from "@/lib/actions/clientes"
import { getAjustes } from "@/lib/actions/ajustes"
import { PresupuestoForm } from "../presupuesto-form"

export default async function NuevoPresupuestoPage() {
  const [clientes, { settings }] = await Promise.all([listClientes(), getAjustes()])

  const hoy = new Date().toISOString().slice(0, 10)

  return (
    <div className="grid gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Nuevo presupuesto</h1>
        <p className="text-muted-foreground text-sm mt-1">
          Selecciona cliente, añade líneas y guarda como borrador.
        </p>
      </div>
      {clientes.length === 0 ? (
        <div className="border rounded-lg p-8 text-center text-muted-foreground">
          Primero crea un cliente en la sección Clientes.
        </div>
      ) : (
        <PresupuestoForm
          clientes={clientes}
          modo="crear"
          initial={{
            clienteId: "",
            fecha: hoy,
            titulo: "",
            descripcionObra: "",
            igic: settings?.igicDefault ?? "7.00",
            condicionesPago:
              settings?.condicionesPagoDefault ??
              "Forma de pago: 50% al inicio del trabajo, 25% a mitad de obra, 25% restante a la finalización.",
            notas: "",
            lineas: [
              {
                descripcion: "",
                cantidad: "1",
                unidad: "ud",
                precioUnitario: settings?.precioM2Default ?? "0",
                igicLinea: null,
              },
            ],
          }}
        />
      )}
    </div>
  )
}
