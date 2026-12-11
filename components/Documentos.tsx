import Link from 'next/link'
import { fechaHora } from '@/lib/formato'
import type { Orden, Receta } from '@/lib/consultorio'
import { anularDocumento } from '@/app/cita/[id]/acciones'

// Recetas y órdenes de estudio emitidas, con imprimir y anular
export function Documentos({ recetas, ordenes, anular = true }: { recetas: Receta[]; ordenes: Orden[]; anular?: boolean }) {
  const docs = [
    ...recetas.map((r) => ({ tipo: 'receta' as const, id: r.id, folio: r.folio, en: r.creada_en, anulada: r.anulada_en, texto: r.items.map((i) => i.medicamento).join(', ') })),
    ...ordenes.map((o) => ({ tipo: 'orden' as const, id: o.id, folio: o.folio, en: o.creada_en, anulada: o.anulada_en, texto: o.estudios.map((e) => e.nombre).join(', ') })),
  ].sort((a, b) => b.en.localeCompare(a.en))
  if (docs.length === 0) return <p className="text-sm text-slate-500">Sin recetas ni órdenes.</p>
  return (
    <ul className="divide-y divide-slate-100 text-sm">
      {docs.map((d) => (
        <li key={d.id} className="flex flex-wrap items-center gap-2 py-2">
          <span className={`font-mono text-xs ${d.anulada ? 'text-slate-400 line-through' : 'font-semibold'}`}>{d.folio}</span>
          <span className="text-xs text-slate-500">{fechaHora(d.en)}</span>
          <span className={`min-w-0 flex-1 truncate ${d.anulada ? 'text-slate-400 line-through' : ''}`}>{d.texto}</span>
          {d.anulada ? (
            <span className="text-xs text-red-700">Anulada</span>
          ) : (
            <>
              <Link href={`/imprimir/${d.tipo}/${d.id}`} className="text-sky-700 hover:underline">
                Imprimir
              </Link>
              {anular && (
                <form action={anularDocumento}>
                  <input type="hidden" name="tipo" value={d.tipo === 'receta' ? 'receta' : 'orden'} />
                  <input type="hidden" name="id" value={d.id} />
                  <button className="text-xs text-red-700 hover:underline">Anular</button>
                </form>
              )}
            </>
          )}
        </li>
      ))}
    </ul>
  )
}
