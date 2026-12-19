'use client'

import { startTransition, useActionState, useRef, useState } from 'react'
import { BotonDictado } from '@/components/BotonDictado'
import { Buscador } from '@/components/Buscador'
import { CAMPOS_NOTA } from '@/lib/consultorio'
import { claseCampo, claseEtiqueta } from '@/lib/estilos'
import type { Cie10, EstadoNota as Estado } from '@/app/cita/[id]/acciones'

// Historia clínica (primera vez) o nota de consulta, con diagnósticos CIE-10 y firma
export function NotaConsulta({
  accion,
  buscar,
  tipoInicial,
  contenido,
  diagnosticos: dxInicial,
  mujer,
}: {
  accion: (previo: Estado, datos: FormData) => Promise<Estado>
  buscar: (q: string) => Promise<Cie10[]>
  tipoInicial: 'historia' | 'consulta'
  contenido: Record<string, string>
  diagnosticos: { clave: string; nombre: string }[]
  mujer: boolean
}) {
  const [estado, ejecutar, pendiente] = useActionState(accion, null)
  const [tipo, setTipo] = useState(tipoInicial)
  const [dx, setDx] = useState(dxInicial)

  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault()
        const fd = new FormData(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter)
        startTransition(() => ejecutar(fd))
      }}
    >
      <div className="flex flex-wrap gap-4 text-sm">
        {(['historia', 'consulta'] as const).map((t) => (
          <label key={t} className="flex items-center gap-1">
            <input type="radio" name="tipo" value={t} checked={tipo === t} onChange={() => setTipo(t)} />
            {t === 'historia' ? 'Historia clínica' : 'Nota de consulta'}
          </label>
        ))}
      </div>
      {CAMPOS_NOTA[tipo]
        .filter((c) => !c.soloMujer || mujer)
        .map((c) => (
          <CampoNota
            key={`${tipo}-${c.clave}`}
            clave={c.clave}
            titulo={c.titulo}
            filas={c.filas}
            inicial={contenido[c.clave] ?? (c.clave === 'subjetivo' ? contenido.padecimiento : c.clave === 'padecimiento' ? contenido.subjetivo : '') ?? ''}
          />
        ))}
      <fieldset className="space-y-2 rounded-lg border border-slate-200 p-3">
        <legend className="px-1 text-sm font-semibold text-slate-800">Diagnósticos (CIE-10)</legend>
        <Buscador<Cie10>
          etiqueta="Buscar diagnóstico"
          placeholder="Ej. diabetes, hipertensión, J00…"
          buscar={buscar}
          clave={(c) => c.codigo}
          render={(c) => (
            <>
              <span className="font-mono font-semibold">{c.codigo}</span> {c.descripcion}
            </>
          )}
          alElegir={(c) => setDx((x) => (x.some((y) => y.clave === c.codigo) ? x : [...x, { clave: c.codigo, nombre: c.descripcion }]))}
        />
        {dx.length > 0 && (
          <ul className="space-y-1">
            {dx.map((d) => (
              <li key={d.clave} className="flex items-center gap-2 rounded bg-slate-50 px-2 py-1 text-sm">
                <span className="font-mono font-semibold">{d.clave}</span> {d.nombre}
                <button type="button" onClick={() => setDx((x) => x.filter((y) => y.clave !== d.clave))} className="ml-auto text-xs text-red-700 hover:underline">
                  Quitar
                </button>
              </li>
            ))}
          </ul>
        )}
        <input type="hidden" name="diagnosticos" value={JSON.stringify(dx)} />
      </fieldset>
      {estado?.pedirContrasena && (
        <label className={`${claseEtiqueta} max-w-xs`}>
          Tu contraseña (para firmar)
          <input type="password" name="contrasena" autoComplete="current-password" autoFocus className={claseCampo} />
        </label>
      )}
      {estado && (
        <p role={estado.error ? 'alert' : 'status'} className={`text-sm ${estado.error ? 'text-red-700' : 'text-emerald-800'}`}>
          {estado.error ?? estado.ok}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <button type="submit" name="accion" value="guardar" disabled={pendiente} className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium hover:bg-slate-50 disabled:opacity-50">
          Guardar borrador
        </button>
        <button type="submit" name="accion" value="firmar" disabled={pendiente} className="rounded-lg bg-sky-700 px-4 py-2 text-sm font-medium text-white hover:bg-sky-800 disabled:opacity-50">
          Firmar nota
        </button>
      </div>
      <p className="text-xs text-slate-500">Al firmar, la nota queda sellada y ya no se puede modificar (NOM-004). Si hay que corregir algo, se agrega una nota nueva.</p>
    </form>
  )
}

// Un campo de la nota con su botón de dictado; lo dictado se agrega al final de lo escrito
function CampoNota({ clave, titulo, filas, inicial }: { clave: string; titulo: string; filas: number; inicial: string }) {
  const caja = useRef<HTMLTextAreaElement>(null)
  return (
    <div className={claseEtiqueta}>
      <span className="flex flex-wrap items-center justify-between gap-2">
        <label htmlFor={`nota-${clave}`}>{titulo}</label>
        {filas > 1 && (
          <BotonDictado
            alTexto={(t) => {
              const el = caja.current
              if (!el) return
              const previo = el.value.replace(/\s+$/, '')
              el.value = previo ? `${previo}${/[.!?:]$/.test(previo) ? ' ' : '. '}${t}` : t
              el.focus()
              el.setSelectionRange(el.value.length, el.value.length)
            }}
          />
        )}
      </span>
      <textarea ref={caja} id={`nota-${clave}`} name={clave} rows={filas} defaultValue={inicial} className={claseCampo} />
    </div>
  )
}
