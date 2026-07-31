import { getAjustes } from "@/lib/actions/ajustes"
import { EmpresaForm } from "./empresa-form"
import { SettingsForm } from "./settings-form"
import { CambiarPasswordForm } from "./cambiar-password-form"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

export default async function AjustesPage() {
  const { company, settings } = await getAjustes()

  return (
    <div className="grid gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Ajustes</h1>
        <p className="text-muted-foreground text-sm mt-1">
          Datos de la empresa y valores por defecto para nuevos presupuestos.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Empresa</CardTitle>
          <CardDescription>Se mostrará en la cabecera de los presupuestos.</CardDescription>
        </CardHeader>
        <CardContent>
          <EmpresaForm company={company} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Precios y condiciones por defecto</CardTitle>
          <CardDescription>
            Valores que se precargan al crear un nuevo presupuesto. Se pueden cambiar en cada uno.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <SettingsForm settings={settings} />
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Cambiar contraseña</CardTitle>
          <CardDescription>
            Introduce tu contraseña actual para confirmar el cambio.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <CambiarPasswordForm />
        </CardContent>
      </Card>
    </div>
  )
}
