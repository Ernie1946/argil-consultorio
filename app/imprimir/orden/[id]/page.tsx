import { notFound } from 'next/navigation'
import { exigirMedico } from '@/lib/contexto'
import { crearClienteServidor } from '@/lib/supabase/server'
import { Hoja } from '@/components/Hoja'
import type { Orden, Paciente } from '@/lib/consultorio'

export const dynamic = 'force-dynamic'

const GRUPOS: Record<string, string> = { laboratorio: 'Laboratorio', imagen: 'Imagen', gabinete: 'Gabinete' }

export default async function ImprimirOrden({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const { medico } = await exigirMedico()
  const supabase = await crearClienteServidor()
  const { data: o } = await supabase.from('orden_estudio').select('*').eq('id', id).maybeSingle<Orden>()
  if (!o) notFound()
  const { data: p } = await supabase.from('paciente').select('*').eq('id', o.paciente_id).single<Paciente>()
  if (!p) notFound()
  const grupos = Object.keys(GRUPOS).filter((g) => o.estudios.some((e) => e.tipo === g))
  return (
    <Hoja m={medico} p={p} titulo="Solicitud de estudios" folio={o.folio} emitida={o.creada_en} anulada={o.anulada_en} volver={o.cita_id ? `/cita/${o.cita_id}` : `/pacientes/${p.id}`}>
      {o.diagnostico && (
        <p className="mb-3">
          <span className="font-semibold">Diagnóstico / sospecha: </span>
          {o.diagnostico}
        </p>
      )}
      {grupos.map((g) => (
        <div key={g} className="mb-3">
          <p className="font-semibold uppercase text-sky-900">{GRUPOS[g]}</p>
          <ul className="list-disc pl-6">
            {o.estudios
              .filter((e) => e.tipo === g)
              .map((e) => (
                <li key={e.nombre}>{e.nombre}</li>
              ))}
          </ul>
        </div>
      ))}
      {o.indicaciones && (
        <p className="mt-4 rounded border border-slate-300 p-2">
          <span className="font-semibold">Preparación: </span>
          {o.indicaciones}
        </p>
      )}
    </Hoja>
  )
}
