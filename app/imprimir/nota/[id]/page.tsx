import { notFound } from 'next/navigation'
import { exigirMedico } from '@/lib/contexto'
import { crearClienteServidor } from '@/lib/supabase/server'
import { Hoja } from '@/components/Hoja'
import { CAMPOS_NOTA, resumenSignos, type Nota, type Paciente } from '@/lib/consultorio'

export const dynamic = 'force-dynamic'

export default async function ImprimirNota({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const { medico } = await exigirMedico()
  const supabase = await crearClienteServidor()
  const { data: n } = await supabase.from('nota').select('*').eq('id', id).eq('estado', 'firmada').maybeSingle<Nota>()
  if (!n) notFound()
  const { data: p } = await supabase.from('paciente').select('*').eq('id', n.paciente_id).single<Paciente>()
  if (!p) notFound()
  return (
    <Hoja
      m={medico}
      p={p}
      titulo={n.tipo === 'historia' ? 'Historia clínica' : 'Nota de consulta'}
      emitida={n.firmada_en!}
      volver={`/pacientes/${p.id}`}
      pie={<p className="font-mono text-[10px] text-slate-500">Firmada electrónicamente · sello SHA-256 {n.hash_sha256}</p>}
    >
      {n.signos && Object.keys(n.signos).length > 0 && <p className="mb-3">{resumenSignos(n.signos)}</p>}
      <div className="space-y-2">
        {CAMPOS_NOTA[n.tipo]
          .filter((c) => n.contenido[c.clave])
          .map((c) => (
            <div key={c.clave}>
              <p className="font-semibold text-sky-900">{c.titulo}</p>
              <p className="whitespace-pre-line">{n.contenido[c.clave]}</p>
            </div>
          ))}
        {n.diagnosticos.length > 0 && (
          <div>
            <p className="font-semibold text-sky-900">Diagnósticos (CIE-10)</p>
            <ul className="list-disc pl-6">
              {n.diagnosticos.map((d) => (
                <li key={d.clave}>
                  {d.clave} {d.nombre}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </Hoja>
  )
}
