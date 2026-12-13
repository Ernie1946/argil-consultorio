import Link from 'next/link'
import { exigirConsultorio } from '@/lib/contexto'
import { crearClienteServidor } from '@/lib/supabase/server'
import { Encabezado, Pagina } from '@/components/Encabezado'
import { FormConDuplicados } from '@/components/FormConDuplicados'
import { CamposPaciente } from '@/components/CamposPaciente'
import { crearPaciente } from './acciones'
import { claseCampo, claseTarjeta } from '@/lib/estilos'
import { edad } from '@/lib/formato'
import { textoSexo } from '@/lib/consultorio'

export const dynamic = 'force-dynamic'

export default async function Pacientes({ searchParams }: { searchParams: Promise<{ q?: string; nuevo?: string }> }) {
  const ctx = await exigirConsultorio()
  const { q: qq, nuevo } = await searchParams
  const q = (qq ?? '').trim()
  const supabase = await crearClienteServidor()
  let consulta = supabase.from('paciente').select('id, expediente, nombre, apellidos, sexo, fecha_nacimiento, telefono', { count: 'exact' }).eq('medico_id', ctx.medico.id).eq('activo', true)
  if (q) consulta = consulta.ilike('busqueda', `%${q.toLowerCase().replace(/[%_]/g, '')}%`)
  const { data, count } = await consulta.order(q ? 'apellidos' : 'creado_en', { ascending: !!q }).limit(50)

  return (
    <>
      <Encabezado ctx={ctx} activo="pacientes" />
      <Pagina>
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="mr-auto text-2xl font-semibold">Pacientes</h1>
          <span className="text-sm text-slate-500">{count ?? 0} {q ? 'encontrados' : 'registrados'}</span>
          {ctx.es_medico && (
            <Link href="/pacientes/duplicados" className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm hover:bg-slate-50">
              Revisar duplicados
            </Link>
          )}
          <Link href="/pacientes?nuevo=1" className="rounded-md bg-sky-700 px-3 py-1.5 text-sm font-medium text-white hover:bg-sky-800">
            + Paciente
          </Link>
        </div>
        {nuevo && (
          <section className={`${claseTarjeta} space-y-3`}>
            <h2 className="font-semibold">Registrar paciente</h2>
            <FormConDuplicados accion={crearPaciente} boton="Registrar paciente" destino={{ tipo: 'expediente' }}>
              <CamposPaciente />
            </FormConDuplicados>
          </section>
        )}
        <form className="flex gap-2">
          <input name="q" defaultValue={q} placeholder="Buscar por nombre, expediente, CURP o teléfono" aria-label="Buscar paciente" className={claseCampo} />
          <button className="mt-1 rounded-lg border border-slate-300 bg-white px-4 text-sm hover:bg-slate-50">Buscar</button>
        </form>
        <ul className={`${claseTarjeta} divide-y divide-slate-100 p-0`}>
          {(data ?? []).length === 0 && <li className="p-4 text-sm text-slate-500">{q ? `Nadie coincide con “${q}”.` : 'Aún no hay pacientes.'}</li>}
          {(data ?? []).map((p) => (
            <li key={p.id}>
              <Link href={`/pacientes/${p.id}`} className="flex flex-wrap items-center gap-x-3 px-4 py-2 text-sm hover:bg-sky-50">
                <span className="w-16 font-mono text-slate-500">{p.expediente}</span>
                <span className="font-medium">
                  {p.apellidos}, {p.nombre}
                </span>
                <span className="text-slate-500">
                  {textoSexo(p.sexo as 'H' | 'M' | null)}
                  {edad(p.fecha_nacimiento) !== null && ` · ${edad(p.fecha_nacimiento)} años`}
                </span>
                {p.telefono && <span className="ml-auto text-slate-500">{p.telefono}</span>}
              </Link>
            </li>
          ))}
        </ul>
        {!q && (count ?? 0) > 50 && <p className="text-xs text-slate-500">Se muestran los 50 más recientes. Usa el buscador para encontrar a los demás.</p>}
      </Pagina>
    </>
  )
}
