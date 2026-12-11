import { notFound } from 'next/navigation'
import { exigirMedico } from '@/lib/contexto'
import { crearClienteServidor } from '@/lib/supabase/server'
import { Hoja } from '@/components/Hoja'
import type { Paciente, Receta } from '@/lib/consultorio'

export const dynamic = 'force-dynamic'

export default async function ImprimirReceta({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const { medico } = await exigirMedico()
  const supabase = await crearClienteServidor()
  const { data: r } = await supabase.from('receta').select('*').eq('id', id).maybeSingle<Receta>()
  if (!r) notFound()
  const { data: p } = await supabase.from('paciente').select('*').eq('id', r.paciente_id).single<Paciente>()
  if (!p) notFound()
  return (
    <Hoja
      m={medico}
      p={p}
      titulo="Receta médica"
      folio={r.folio}
      emitida={r.creada_en}
      anulada={r.anulada_en}
      volver={r.cita_id ? `/cita/${r.cita_id}` : `/pacientes/${p.id}`}
      pie={r.indicaciones && <p className="whitespace-pre-line rounded border border-slate-300 p-2"><span className="font-semibold">Indicaciones: </span>{r.indicaciones}</p>}
    >
      {(r.peso_kg || r.talla_cm || r.diagnostico) && (
        <p className="mb-3 text-[12px] text-slate-700">
          {r.peso_kg && `Peso ${r.peso_kg} kg`}
          {r.peso_kg && r.talla_cm && ' · '}
          {r.talla_cm && `Talla ${r.talla_cm} cm`}
          {r.diagnostico && `${r.peso_kg || r.talla_cm ? ' · ' : ''}Dx: ${r.diagnostico}`}
        </p>
      )}
      <p className="mb-2 text-2xl font-bold italic text-sky-900">Rp.</p>
      <ol className="space-y-3">
        {r.items.map((it, i) => (
          <li key={i} className="grid grid-cols-[1.5rem_1fr] gap-1">
            <span className="font-semibold">{i + 1}.</span>
            <div>
              <p className="font-semibold uppercase">
                {it.medicamento}
                {it.cantidad && <span className="font-normal normal-case text-slate-600"> — {it.cantidad}</span>}
              </p>
              <p>{it.indicacion}</p>
            </div>
          </li>
        ))}
      </ol>
    </Hoja>
  )
}
