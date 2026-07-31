"use client"

import { useState } from "react"
import { toast } from "sonner"
import { useGuestStore } from "@/lib/guest/store"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"

export function AjustesTab() {
  const empresa = useGuestStore((s) => s.empresa)
  const settings = useGuestStore((s) => s.settings)
  const setEmpresa = useGuestStore((s) => s.setEmpresa)
  const setSettings = useGuestStore((s) => s.setSettings)

  const [e, setE] = useState(empresa)
  const [s, setS] = useState(settings)

  return (
    <div className="grid gap-6">
      <section className="border rounded-lg p-4 grid gap-3">
        <div>
          <h2 className="font-medium">Empresa</h2>
          <p className="text-xs text-muted-foreground">Aparece en la cabecera de presupuestos y PDF.</p>
        </div>
        <F label="Nombre *" v={e.nombre} on={(v) => setE({ ...e, nombre: v })} />
        <div className="grid sm:grid-cols-2 gap-3">
          <F label="CIF" v={e.cif ?? ""} on={(v) => setE({ ...e, cif: v || null })} />
          <F label="Teléfono" v={e.telefono ?? ""} on={(v) => setE({ ...e, telefono: v || null })} />
          <F label="Email" v={e.email ?? ""} on={(v) => setE({ ...e, email: v || null })} type="email" />
          <F label="IBAN" v={e.iban ?? ""} on={(v) => setE({ ...e, iban: v || null })} />
        </div>
        <F label="Dirección" v={e.direccion ?? ""} on={(v) => setE({ ...e, direccion: v || null })} />
        <div className="grid sm:grid-cols-3 gap-3">
          <F label="CP" v={e.codigoPostal ?? ""} on={(v) => setE({ ...e, codigoPostal: v || null })} />
          <F label="Ciudad" v={e.ciudad ?? ""} on={(v) => setE({ ...e, ciudad: v || null })} />
          <F label="Provincia" v={e.provincia ?? ""} on={(v) => setE({ ...e, provincia: v || null })} />
        </div>
        <div className="flex justify-end">
          <Button onClick={() => { if (!e.nombre.trim()) return toast.error("Nombre obligatorio"); setEmpresa(e); toast.success("Empresa guardada") }}>
            Guardar empresa
          </Button>
        </div>
      </section>

      <section className="border rounded-lg p-4 grid gap-3">
        <div>
          <h2 className="font-medium">Precios y condiciones</h2>
          <p className="text-xs text-muted-foreground">Valores precargados al crear presupuestos.</p>
        </div>
        <div className="grid sm:grid-cols-3 gap-3">
          <F label="Precio m² (€)" v={s.precioM2Default ?? ""} on={(v) => setS({ ...s, precioM2Default: v || null })} />
          <F label="Precio hora (€)" v={s.precioHoraDefault ?? ""} on={(v) => setS({ ...s, precioHoraDefault: v || null })} />
          <F label="IGIC (%)" v={s.igicDefault} on={(v) => setS({ ...s, igicDefault: v })} />
        </div>
        <div className="grid gap-2">
          <Label>Condiciones de pago por defecto</Label>
          <Textarea rows={3} value={s.condicionesPagoDefault} onChange={(ev) => setS({ ...s, condicionesPagoDefault: ev.target.value })} />
        </div>
        <div className="flex justify-end">
          <Button onClick={() => { setSettings(s); toast.success("Ajustes guardados") }}>
            Guardar ajustes
          </Button>
        </div>
      </section>
    </div>
  )
}

function F({ label, v, on, type = "text" }: { label: string; v: string; on: (v: string) => void; type?: string }) {
  return (
    <div className="grid gap-2">
      <Label>{label}</Label>
      <Input type={type} value={v} onChange={(e) => on(e.target.value)} />
    </div>
  )
}
