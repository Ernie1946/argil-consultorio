import Link from 'next/link'
import { fechaHora } from '@/lib/formato'
import { CAMPOS_NOTA, resumenSignos, type Nota } from '@/lib/consultorio'

// Nota firmada (historia clínica o nota de consulta)
export function NotaFirmada({ n, imprimir = true }: { n: Nota; imprimir?: boolean }) {
  return (
    <article className="space-y-1 border-t border-slate-100 pt-3 text-sm first:border-0 first:pt-0">
      <p className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
        {n.tipo === 'historia' ? 'Historia clínica' : 'Nota de consulta'} · {fechaHora(n.firmada_en)}
        {imprimir && (
          <Link href={`/imprimir/nota/${n.id}`} className="ml-auto font-normal normal-case tracking-normal text-sky-700 hover:underline">
            Imprimir
          </Link>
        )}
      </p>
      {n.signos && Object.keys(n.signos).length > 0 && <p className="text-slate-600">{resumenSignos(n.signos)}</p>}
      {CAMPOS_NOTA[n.tipo]
        .filter((c) => n.contenido[c.clave])
        .map((c) => (
          <p key={c.clave} className="whitespace-pre-line">
            <span className="font-medium text-slate-700">{c.titulo}: </span>
            {n.contenido[c.clave]}
          </p>
        ))}
      {n.diagnosticos.length > 0 && (
        <p>
          <span className="font-medium text-slate-700">Diagnósticos: </span>
          {n.diagnosticos.map((d) => `${d.clave} ${d.nombre}`).join('; ')}
        </p>
      )}
    </article>
  )
}
