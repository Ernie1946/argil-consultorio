'use client'

import { useActionState, useState } from 'react'
import type { EstadoEnlace } from '@/app/pacientes/[id]/resultados/acciones'
import { claseCampo } from '@/lib/estilos'

// Crea el enlace personal y lo muestra una sola vez para copiarlo o mandarlo por WhatsApp
export function CompartirResultados({
  accion,
  resultados,
}: {
  accion: (p: EstadoEnlace, d: FormData) => Promise<EstadoEnlace>
  resultados: { id: string; texto: string; marcado: boolean }[]
}) {
  const [estado, ejecutar, pendiente] = useActionState(accion, null)
  const [copiado, setCopiado] = useState(false)
  return (
    <div className="space-y-3">
      <form action={ejecutar} className="space-y-2">
        <ul className="max-h-52 space-y-1 overflow-y-auto text-sm">
          {resultados.map((r) => (
            <li key={r.id}>
              <label className="flex items-start gap-2">
                <input type="checkbox" name="resultado" value={r.id} defaultChecked={r.marcado} className="mt-1" />
                {r.texto}
              </label>
            </li>
          ))}
        </ul>
        <div className="flex flex-wrap items-end gap-2">
          <label className="text-sm text-slate-700">
            Vigencia
            <select name="dias" defaultValue="7" className={claseCampo}>
              <option value="3">3 días</option>
              <option value="7">7 días</option>
              <option value="15">15 días</option>
              <option value="30">30 días</option>
            </select>
          </label>
          <button disabled={pendiente} className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800 disabled:opacity-50">
            {pendiente ? 'Creando…' : 'Crear enlace para el paciente'}
          </button>
        </div>
      </form>
      {estado?.error && (
        <p role="alert" className="text-sm text-red-700">
          {estado.error}
        </p>
      )}
      {estado?.url && (
        <div className="space-y-2 rounded-lg border border-emerald-300 bg-emerald-50 p-3" role="status">
          <p className="text-sm font-medium text-emerald-900">Enlace listo, válido hasta el {estado.vence}. Cópialo ahora: por seguridad no se vuelve a mostrar.</p>
          <input readOnly value={estado.url} aria-label="Enlace para el paciente" onFocus={(e) => e.currentTarget.select()} className={`${claseCampo} font-mono text-xs`} />
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={async () => {
                await navigator.clipboard.writeText(estado.url!)
                setCopiado(true)
              }}
              className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm hover:bg-slate-50"
            >
              {copiado ? 'Copiado ✓' : 'Copiar enlace'}
            </button>
            {estado.whatsapp && (
              <a href={estado.whatsapp} target="_blank" rel="noopener noreferrer" className="rounded-md bg-green-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-green-700">
                Enviar por WhatsApp
              </a>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
