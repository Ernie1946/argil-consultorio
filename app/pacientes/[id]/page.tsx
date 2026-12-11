import Link from 'next/link'
import { notFound } from 'next/navigation'
import { exigirConsultorio } from '@/lib/contexto'
import { crearClienteServidor } from '@/lib/supabase/server'
import { Encabezado, Pagina } from '@/components/Encabezado'
import { FormAccion } from '@/components/FormAccion'
import { CamposPaciente } from '@/components/CamposPaciente'
import { NotaFirmada } from '@/components/NotaFirmada'
import { Documentos } from '@/components/Documentos'
import { actualizarPaciente } from '../acciones'
import { ESTADO_CITA, type Cita, type Nota, type Orden, type Paciente, type Receta } from '@/lib/consultorio'
import { edad, fecha, fechaHora } from '@/lib/formato'
import { claseTarjeta } from '@/lib/estilos'

export const dynamic = 'force-dynamic'

export default async function PacienteDetalle({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const ctx = await exigirConsultorio()
  const supabase = await crearClienteServidor()
  const { data: p } = await supabase.from('paciente').select('*').eq('id', id).eq('medico_id', ctx.medico.id).maybeSingle<Paciente>()
  if (!p) notFound()
  const { data: citas } = await supabase.from('cita').select('*').eq('paciente_id', id).order('inicio', { ascending: false }).limit(100)

  let notas: Nota[] = []
  let recetas: Receta[] = []
  let ordenes: Orden[] = []
  if (ctx.es_medico) {
    await supabase.rpc('registrar_lectura', { p_paciente: id })
    const [n, r, o] = await Promise.all([
      supabase.from('nota').select('*').eq('paciente_id', id).eq('estado', 'firmada').order('firmada_en', { ascending: false }),
      supabase.from('receta').select('*').eq('paciente_id', id).order('creada_en', { ascending: false }),
      supabase.from('orden_estudio').select('*').eq('paciente_id', id).order('creada_en', { ascending: false }),
    ])
    notas = (n.data ?? []) as Nota[]
    recetas = (r.data ?? []) as Receta[]
    ordenes = (o.data ?? []) as Orden[]
  }
  const años = edad(p.fecha_nacimiento)
  const dx = [...new Map(notas.flatMap((n) => n.diagnosticos).map((d) => [d.clave, d])).values()]

  return (
    <>
      <Encabezado ctx={ctx} activo="pacientes" />
      <Pagina>
        <div className="flex flex-wrap items-baseline gap-x-3">
          <h1 className="text-2xl font-semibold">
            {p.nombre} {p.apellidos}
          </h1>
          <span className="text-sm text-slate-500">
            {p.expediente} · {p.sexo === 'M' ? 'Mujer' : 'Hombre'}
            {años !== null && ` · ${años} años (${fecha(p.fecha_nacimiento)})`}
            {p.tipo_sangre && ` · ${p.tipo_sangre}`}
          </span>
          <Link href={`/agenda/nueva?paciente=${p.id}`} className="ml-auto rounded-md bg-sky-700 px-3 py-1.5 text-sm font-medium text-white hover:bg-sky-800">
            Agendar cita
          </Link>
        </div>
        <p className={`rounded-lg px-3 py-2 text-sm ${p.alergias && !/negad/i.test(p.alergias) ? 'bg-red-50 font-medium text-red-800' : 'bg-slate-50 text-slate-600'}`}>
          Alergias: {p.alergias || 'no registradas'}
        </p>

        <div className="grid gap-4 lg:grid-cols-[3fr_2fr]">
          <div className="space-y-4">
            {ctx.es_medico && (
              <section className={`${claseTarjeta} space-y-3`}>
                <h2 className="font-semibold">Expediente clínico</h2>
                {dx.length > 0 && (
                  <p className="text-sm">
                    <span className="font-medium text-slate-700">Diagnósticos registrados: </span>
                    {dx.map((d) => `${d.clave} ${d.nombre}`).join('; ')}
                  </p>
                )}
                {notas.length === 0 ? <p className="text-sm text-slate-500">Aún no hay notas firmadas.</p> : notas.map((n) => <NotaFirmada key={n.id} n={n} />)}
              </section>
            )}
            {ctx.es_medico && (
              <section className={`${claseTarjeta} space-y-2`}>
                <h2 className="font-semibold">Recetas y órdenes</h2>
                <Documentos recetas={recetas} ordenes={ordenes} />
              </section>
            )}
            <section className={`${claseTarjeta} space-y-2`}>
              <h2 className="font-semibold">Citas</h2>
              {(citas ?? []).length === 0 && <p className="text-sm text-slate-500">Sin citas.</p>}
              <ul className="divide-y divide-slate-100 text-sm">
                {((citas ?? []) as Cita[]).map((c) => (
                  <li key={c.id} className="flex flex-wrap items-center gap-2 py-1.5">
                    <span className="font-mono text-xs">{fechaHora(c.inicio)}</span>
                    <span className={`rounded-full px-2 py-0.5 text-xs ${ESTADO_CITA[c.estado].color}`}>{ESTADO_CITA[c.estado].texto}</span>
                    <span className="text-slate-600">{c.motivo}</span>
                    {ctx.es_medico && !['cancelada', 'no_asistio'].includes(c.estado) && (
                      <Link href={`/cita/${c.id}`} className="ml-auto text-sky-700 hover:underline">
                        {c.estado === 'atendida' ? 'Ver' : 'Atender'}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          </div>
          <section className={`${claseTarjeta} h-fit space-y-3`}>
            <h2 className="font-semibold">Datos del paciente</h2>
            <FormAccion accion={actualizarPaciente} boton="Guardar cambios" variante="secundario">
              <input type="hidden" name="id" value={p.id} />
              <CamposPaciente p={p} />
            </FormAccion>
          </section>
        </div>
      </Pagina>
    </>
  )
}
