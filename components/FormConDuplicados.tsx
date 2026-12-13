'use client'

import { startTransition, useActionState, useRef } from 'react'
import Link from 'next/link'
import type { EstadoPaciente } from '@/lib/pacientes'

// Alta de paciente que avisa si ya parece estar registrado antes de duplicarlo
export function FormConDuplicados({
  accion,
  boton,
  destino,
  children,
}: {
  accion: (p: EstadoPaciente, d: FormData) => Promise<EstadoPaciente>
  boton: string
  destino: { tipo: 'expediente' } | { tipo: 'agenda'; fecha: string; hora: string }
  children: React.ReactNode
}) {
  const [estado, ejecutar, pendiente] = useActionState(accion, null)
  const form = useRef<HTMLFormElement>(null)
  const forzar = useRef<HTMLInputElement>(null)
  const enviar = (forzando: boolean) => {
    if (!form.current) return
    forzar.current!.value = forzando ? '1' : ''
    const fd = new FormData(form.current)
    startTransition(() => ejecutar(fd))
  }
  return (
    <form
      ref={form}
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault()
        enviar(false)
      }}
    >
      <input ref={forzar} type="hidden" name="forzar" />
      {children}
      {estado?.error && (
        <p role="alert" className="text-sm text-red-700">
          {estado.error}
        </p>
      )}
      {estado?.duplicados && estado.duplicados.length > 0 && (
        <div role="alert" className="space-y-2 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm">
          <p className="font-medium text-amber-900">¿Ya está registrado? Encontramos pacientes parecidos:</p>
          <ul className="space-y-1">
            {estado.duplicados.map((d) => (
              <li key={d.id} className="flex flex-wrap items-center gap-2">
                <span className="font-medium">
                  {d.nombre} {d.apellidos}
                </span>
                <span className="text-xs text-slate-600">
                  {d.expediente}
                  {d.telefono && ` · ${d.telefono}`} · {d.motivo}
                </span>
                <Link
                  href={destino.tipo === 'agenda' ? `/agenda/nueva?paciente=${d.id}&fecha=${destino.fecha}&hora=${destino.hora}` : `/pacientes/${d.id}`}
                  className="ml-auto rounded-md bg-sky-700 px-2 py-1 text-xs font-medium text-white hover:bg-sky-800"
                >
                  {destino.tipo === 'agenda' ? 'Es este: agendarlo' : 'Es este: abrir expediente'}
                </Link>
              </li>
            ))}
          </ul>
          <button type="button" disabled={pendiente} onClick={() => enviar(true)} className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm hover:bg-slate-50">
            No, es otra persona: registrarlo
          </button>
        </div>
      )}
      <button disabled={pendiente} className="rounded-lg bg-sky-700 px-4 py-2 text-sm font-medium text-white hover:bg-sky-800 disabled:opacity-50">
        {pendiente ? 'Guardando…' : boton}
      </button>
    </form>
  )
}
