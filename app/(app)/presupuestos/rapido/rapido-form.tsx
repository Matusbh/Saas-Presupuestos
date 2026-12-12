"use client"

import { useMemo, useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { generarBorradorIA } from "@/lib/actions/borrador-ia"
import { MAX_TEXTO_IA } from "@/lib/ia/esquema"

export function RapidoForm({ clientes }: { clientes: { id: string; nombre: string }[] }) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [clienteId, setClienteId] = useState("")
  const [texto, setTexto] = useState("")
  const clienteItems = useMemo(
    () => clientes.map((c) => ({ value: c.id, label: c.nombre })),
    [clientes]
  )

  function generar() {
    startTransition(async () => {
      const res = await generarBorradorIA({ clienteId, texto })
      if (!res.ok) {
        toast.error(res.error)
        return
      }
      toast.success(
        res.avisos.length > 0
          ? "Borrador listo. Hay avisos en las notas internas."
          : "Borrador listo. Revisa las líneas marcadas."
      )
      router.push(`/presupuestos/${res.id}/editar`)
    })
  }

  const listo = clienteId !== "" && texto.trim().length >= 10 && !pending

  return (
    <div className="grid gap-5">
      <div className="grid gap-2">
        <Label htmlFor="cliente" className="text-base">
          Cliente
        </Label>
        <Select
          value={clienteId}
          onValueChange={(v) => setClienteId(v ?? "")}
          items={clienteItems}
        >
          <SelectTrigger id="cliente" className="w-full text-base data-[size=default]:h-11">
            <SelectValue placeholder="Elige el cliente" />
          </SelectTrigger>
          <SelectContent>
            {clienteItems.map((c) => (
              <SelectItem key={c.value} value={c.value}>
                {c.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="grid gap-2">
        <Label htmlFor="texto" className="text-base">
          ¿Qué hay que hacer?
        </Label>
        <Textarea
          id="texto"
          rows={8}
          className="text-base"
          value={texto}
          maxLength={MAX_TEXTO_IA}
          onChange={(e) => setTexto(e.target.value)}
          placeholder="Ej: baño de 2,40 por 1,80. Quitar alicatado, poner cerámica nueva en paredes y suelo, cambiar plato de ducha de 120."
        />
        <p className="text-xs text-muted-foreground text-right">
          {texto.length} / {MAX_TEXTO_IA}
        </p>
      </div>

      <Button size="lg" className="h-12 text-base" onClick={generar} disabled={!listo}>
        {pending ? "Preparando borrador… (unos segundos)" : "Generar borrador"}
      </Button>
      <p className="text-sm text-muted-foreground">
        Las cuentas (importes, IGIC y total) las hace PresuPro, no la IA. El borrador no se puede
        enviar hasta que revises cada línea.
      </p>
    </div>
  )
}
