import Link from 'next/link'
import { notFound } from 'next/navigation'
import { exigirMedico } from '@/lib/contexto'
import { crearClienteServidor } from '@/lib/supabase/server'
import { Encabezado, Pagina } from '@/components/Encabezado'
import { FormSignos } from '@/components/FormSignos'
import { NotaConsulta } from '@/components/NotaConsulta'
import { NotaFirmada } from '@/components/NotaFirmada'
import { RecetaForm } from '@/components/RecetaForm'
import { OrdenForm } from '@/components/OrdenForm'
import { Documentos } from '@/components/Documentos'
import { ResumenControl } from '@/components/ResumenControl'
import { cargarSeguimiento } from '@/lib/seguimiento'
import { guardarSignos } from '@/app/agenda/acciones'
import { buscarCie10, buscarMedicamento, crearOrden, crearReceta, guardarNota } from './acciones'
import { ESTADO_CITA, imc, textoSexo, faltanDatos, type Cita, type Nota, type Orden, type Paciente, type Receta } from '@/lib/consultorio'
import { edad, fecha, fechaHora, fechaLocalDe } from '@/lib/formato'
import { claseTarjeta } from '@/lib/estilos'

export const dynamic = 'force-dynamic'

export default async function Consulta({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const ctx = await exigirMedico()
  const supabase = await crearClienteServidor()
  const { data: c } = await supabase.from('cita').select('*').eq('id', id).eq('medico_id', ctx.medico.id).maybeSingle<Cita>()
  if (!c) notFound()
  const [{ data: p }, { data: notas }, { data: recetas }, { data: ordenes }] = await Promise.all([
    supabase.from('paciente').select('*').eq('id', c.paciente_id).single<Paciente>(),
    supabase.from('nota').select('*').eq('paciente_id', c.paciente_id).order('creado_en', { ascending: false }),
    supabase.from('receta').select('*').eq('cita_id', id).order('creada_en', { ascending: false }),
    supabase.from('orden_estudio').select('*').eq('cita_id', id).order('creada_en', { ascending: false }),
  ])
  if (!p) notFound()
  await supabase.rpc('registrar_lectura', { p_paciente: p.id })
  const seguimiento = await cargarSeguimiento(p)
  const todas = (notas ?? []) as Nota[]
  const borrador = todas.find((n) => n.cita_id === id && n.estado === 'borrador')
  const deEsta = todas.filter((n) => n.cita_id === id && n.estado === 'firmada')
  const anteriores = todas.filter((n) => n.cita_id !== id && n.estado === 'firmada')
  const tieneHistoria = todas.some((n) => n.tipo === 'historia' && n.estado === 'firmada')
  const dxBase = borrador?.diagnosticos.length ? borrador.diagnosticos : (deEsta[0]?.diagnosticos ?? anteriores[0]?.diagnosticos ?? [])
  const dxTexto = (deEsta[0]?.diagnosticos ?? borrador?.diagnosticos ?? []).map((d) => d.nombre).join('; ')
  const cerrada = ['cancelada', 'no_asistio'].includes(c.estado)
  const años = edad(p.fecha_nacimiento)
  const i = imc(c.signos)

  return (
    <>
      <Encabezado ctx={ctx} activo="agenda" />
      <Pagina>
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <h1 className="text-2xl font-semibold">
            <Link href={`/pacientes/${p.id}`} className="hover:underline">
              {p.nombre} {p.apellidos}
            </Link>
          </h1>
          <span className="text-sm text-slate-500">
            {p.expediente} · {textoSexo(p.sexo)}
            {años !== null ? ` · ${años} años` : ' · sin fecha de nacimiento'}
          </span>
          <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${ESTADO_CITA[c.estado].color}`}>{ESTADO_CITA[c.estado].texto}</span>
          <span className="text-sm text-slate-500">
            {fechaHora(c.inicio)}
            {c.motivo && ` · ${c.motivo}`}
          </span>
          <Link href={`/agenda?fecha=${fechaLocalDe(c.inicio)}`} className="ml-auto text-sm text-sky-700 hover:underline">
            ← Agenda
          </Link>
        </div>
        <p className={`rounded-lg px-3 py-2 text-sm ${p.alergias && !/negad/i.test(p.alergias) ? 'bg-red-50 font-medium text-red-800' : 'bg-slate-50 text-slate-600'}`}>
          Alergias: {p.alergias || 'no registradas — pregúntalas y anótalas en los datos del paciente'}
        </p>
        {faltanDatos(p).length > 0 && (
          <p className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900" data-incompleto>
            Faltan {faltanDatos(p).join(' y ')} del paciente: se necesitan para firmar la nota y hacer la receta.{' '}
            <Link href={`/pacientes/${p.id}`} className="font-medium underline">
              Completar datos
            </Link>
          </p>
        )}
        {cerrada && <p className="rounded-lg bg-slate-200 px-3 py-2 text-sm">Esta cita está {ESTADO_CITA[c.estado].texto.toLowerCase()}.</p>}

        <div className="grid gap-4 lg:grid-cols-[3fr_2fr]">
          <div className="space-y-4">
            {!cerrada && c.estado !== 'atendida' && (
              <section className={`${claseTarjeta} space-y-2`}>
                <h2 className="font-semibold">
                  Signos vitales y somatometría {i && <span className="text-sm font-normal text-slate-600">· IMC {i}</span>}
                </h2>
                <FormSignos id={c.id} signos={c.signos} accion={guardarSignos} />
              </section>
            )}

            {deEsta.length > 0 && (
              <section className={`${claseTarjeta} space-y-2`}>
                <h2 className="font-semibold">Nota firmada de esta consulta</h2>
                {deEsta.map((n) => (
                  <NotaFirmada key={n.id} n={n} />
                ))}
              </section>
            )}

            {!cerrada && (deEsta.length === 0 || borrador) && (
              <section className={`${claseTarjeta} space-y-2`}>
                <h2 className="font-semibold">{borrador ? 'Nota (borrador)' : 'Nota de la consulta'}</h2>
                {!tieneHistoria && !borrador && <p className="text-sm text-slate-600">Primera vez: elabora la historia clínica.</p>}
                <NotaConsulta
                  accion={guardarNota.bind(null, id)}
                  buscar={buscarCie10}
                  tipoInicial={borrador?.tipo ?? (tieneHistoria ? 'consulta' : 'historia')}
                  contenido={borrador?.contenido ?? {}}
                  diagnosticos={dxBase}
                  mujer={p.sexo === 'M'}
                />
              </section>
            )}
            {!cerrada && deEsta.length > 0 && !borrador && (
              <details className={claseTarjeta}>
                <summary className="cursor-pointer text-sm font-medium text-sky-700">Agregar nota complementaria</summary>
                <div className="mt-3">
                  <NotaConsulta accion={guardarNota.bind(null, id)} buscar={buscarCie10} tipoInicial="consulta" contenido={{}} diagnosticos={deEsta[0].diagnosticos} mujer={p.sexo === 'M'} />
                </div>
              </details>
            )}

            {!cerrada && (
              <section className={`${claseTarjeta} space-y-2`}>
                <h2 className="font-semibold">Receta</h2>
                {!p.fecha_nacimiento && (
                  <p className="text-sm text-amber-800">
                    Falta la fecha de nacimiento del paciente (la receta la lleva).{' '}
                    <Link href={`/pacientes/${p.id}`} className="underline">
                      Captúrala aquí
                    </Link>
                    .
                  </p>
                )}
                <RecetaForm accion={crearReceta.bind(null, id)} buscar={buscarMedicamento} diagnostico={dxTexto} />
              </section>
            )}
            {!cerrada && (
              <details className={claseTarjeta}>
                <summary className="cursor-pointer font-semibold">Orden de estudios</summary>
                <div className="mt-3">
                  <OrdenForm accion={crearOrden.bind(null, id)} diagnostico={dxTexto} />
                </div>
              </details>
            )}
            <section className={`${claseTarjeta} space-y-2`}>
              <h2 className="font-semibold">Documentos de esta consulta</h2>
              <Documentos recetas={(recetas ?? []) as Receta[]} ordenes={(ordenes ?? []) as Orden[]} />
            </section>
          </div>

          <aside className="h-fit space-y-4">
            <div className={claseTarjeta}>
              <ResumenControl s={seguimiento} paciente={p.id} />
            </div>
            <div className={`${claseTarjeta} space-y-3`}>
            <h2 className="font-semibold">Otras notas del paciente</h2>
            {p.fecha_nacimiento && <p className="text-xs text-slate-500">Nació el {fecha(p.fecha_nacimiento)}</p>}
            {anteriores.length === 0 ? <p className="text-sm text-slate-500">No hay otras notas firmadas.</p> : anteriores.slice(0, 10).map((n) => <NotaFirmada key={n.id} n={n} />)}
            </div>
          </aside>
        </div>
      </Pagina>
    </>
  )
}
