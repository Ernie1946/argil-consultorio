import { notFound } from 'next/navigation'
import { exigirMedico } from '@/lib/contexto'
import { crearClienteServidor } from '@/lib/supabase/server'
import { Encabezado, Pagina } from '@/components/Encabezado'
import { CabezaPaciente } from '@/components/CabezaPaciente'
import { FormAccion } from '@/components/FormAccion'
import { Grafica, Semaforo } from '@/components/Grafica'
import { cargarSeguimiento } from '@/lib/seguimiento'
import { NOMBRE_CRONICO, type Cronicos } from '@/lib/clinica'
import { guardarPerfil, registrarPrevencion, borrarPrevencion } from './acciones'
import type { Paciente } from '@/lib/consultorio'
import { fecha, hoyLocal } from '@/lib/formato'
import { claseCampo, claseTarjeta } from '@/lib/estilos'

export const dynamic = 'force-dynamic'

export default async function Seguimiento({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const ctx = await exigirMedico()
  const supabase = await crearClienteServidor()
  const { data: p } = await supabase.from('paciente').select('*').eq('id', id).eq('medico_id', ctx.medico.id).maybeSingle<Paciente>()
  if (!p) notFound()
  await supabase.rpc('registrar_lectura', { p_paciente: p.id })
  const s = await cargarSeguimiento(p)
  const cronicos = (Object.keys(NOMBRE_CRONICO) as (keyof Cronicos)[]).filter((k) => s.c[k])
  const conDatos = s.indicadores.filter((i) => i.puntos.length > 0)
  const sinDatos = s.indicadores.filter((i) => i.puntos.length === 0)
  const vacunas = s.prevencion.filter((x) => x.regla.tipo === 'vacuna')
  const tamizajes = s.prevencion.filter((x) => x.regla.tipo === 'tamizaje')
  const pendientes = s.prevencion.filter((x) => x.s !== 'verde').length

  return (
    <>
      <Encabezado ctx={ctx} activo="pacientes" />
      <Pagina>
        <CabezaPaciente p={p} activa="seguimiento" esMedico />

        <section className={`${claseTarjeta} space-y-2`}>
          <h2 className="font-semibold">Padecimientos crónicos</h2>
          {cronicos.length ? (
            <p className="flex flex-wrap gap-2">
              {cronicos.map((k) => (
                <span key={k} className="rounded-full bg-sky-100 px-3 py-1 text-sm font-medium text-sky-900">
                  {NOMBRE_CRONICO[k]}
                </span>
              ))}
            </p>
          ) : (
            <p className="text-sm text-slate-500">Ninguno en los diagnósticos firmados (diabetes E10–E14, hipertensión I10–I15, dislipidemia E78, obesidad E66, ERC N18).</p>
          )}
          <p className="text-xs text-slate-500">Se toman de los diagnósticos CIE-10 de las notas firmadas. Las metas se ajustan solas (por ejemplo, LDL menor de 70 si tiene diabetes).</p>
        </section>

        <section className="space-y-2">
          <h2 className="font-semibold">Control</h2>
          {conDatos.length === 0 && <p className={`${claseTarjeta} text-sm text-slate-500`}>Aún no hay signos vitales ni resultados con valores. Se llenan solos con las consultas y los resultados.</p>}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {conDatos.map((i) => (
              <article key={i.clave} className={`${claseTarjeta} space-y-1`} data-indicador={i.clave}>
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-sm font-semibold">{i.nombre}</h3>
                  {i.clave !== 'peso' && (
                    <Semaforo s={i.s}>
                      {i.ultimo!.valor}
                      {i.ultimo!.valor2 !== undefined && `/${i.ultimo!.valor2}`}
                    </Semaforo>
                  )}
                  {i.clave === 'peso' && <span className="text-sm font-medium">{i.ultimo!.valor} kg</span>}
                </div>
                <p className="text-xs text-slate-500">
                  {i.unidad} · último {fecha(i.ultimo!.fecha)}
                  {i.meta && ` · meta ${i.meta}`}
                </p>
                <Grafica puntos={i.puntos} unidad={i.unidad} doble={i.clave === 'ta'} />
              </article>
            ))}
          </div>
          {sinDatos.length > 0 && conDatos.length > 0 && <p className="text-xs text-slate-500">Sin datos todavía: {sinDatos.map((i) => i.nombre).join(', ')}.</p>}
        </section>

        <section className={`${claseTarjeta} space-y-3`}>
          <h2 className="font-semibold">Riesgo cardiovascular a 10 años</h2>
          {'riesgo' in s.riesgo ? (
            <p className="flex flex-wrap items-center gap-3">
              <span className="text-3xl font-bold" data-riesgo={s.riesgo.riesgo}>
                {s.riesgo.riesgo}%
              </span>
              <Semaforo s={s.riesgo.s}>Riesgo {s.riesgo.categoria.toLowerCase()}</Semaforo>
            </p>
          ) : (
            <p className="text-sm text-slate-600">Para calcularlo falta: {s.riesgo.falta.join(', ')}.</p>
          )}
          <form action={guardarPerfil.bind(null, p.id)} className="flex flex-wrap items-center gap-4 text-sm">
            <label className="flex items-center gap-2">
              <input type="checkbox" name="tabaquismo" defaultChecked={s.perfil.tabaquismo} /> Fuma actualmente
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" name="tratamiento_ha" defaultChecked={s.perfil.tratamiento_ha} /> Toma medicamento para la presión
            </label>
            <button className="rounded-md border border-slate-300 px-3 py-1 hover:bg-slate-50">Actualizar</button>
          </form>
          <p className="text-xs text-slate-500">
            Framingham 2008 (D&apos;Agostino), riesgo cardiovascular global. Usa edad, sexo, colesterol total, HDL y presión sistólica más recientes, tabaquismo, tratamiento
            antihipertensivo y diabetes. Bajo menor de 10%, intermedio 10 a 19%, alto 20% o más. En diabéticos de 40 a 75 años las guías indican estatina aunque el riesgo salga bajo.
          </p>
        </section>

        {s.años === null || !p.sexo ? (
          <p className={`${claseTarjeta} text-sm text-amber-800`}>Captura la fecha de nacimiento y el sexo del paciente para ver sus tamizajes y vacunas.</p>
        ) : (
          <section className={`${claseTarjeta} space-y-3`}>
            <h2 className="font-semibold">
              Prevención: tamizajes y vacunas <span className="text-sm font-normal text-slate-500">· {pendientes ? `${pendientes} pendientes o por vencer` : 'todo al día'}</span>
            </h2>
            {[
              ['Tamizajes', tamizajes],
              ['Vacunas', vacunas],
            ].map(([titulo, lista]) => (
              <div key={titulo as string}>
                <h3 className="mb-1 text-sm font-semibold text-slate-700">{titulo as string}</h3>
                <ul className="divide-y divide-slate-100 text-sm">
                  {(lista as typeof s.prevencion).map((x) => (
                    <li key={x.regla.clave} className="py-2" data-prevencion={x.regla.clave}>
                      <div className="flex flex-wrap items-center gap-2">
                        <Semaforo s={x.s}>{x.texto}</Semaforo>
                        <span className="font-medium">{x.regla.nombre}</span>
                        <span className="text-xs text-slate-500">
                          {x.regla.cada === null ? 'una vez' : x.regla.cada === 12 ? 'cada año' : x.regla.cada > 12 ? `cada ${x.regla.cada / 12} años` : `cada ${x.regla.cada} meses`} · {x.regla.fuente}
                        </span>
                        <span className="ml-auto text-xs text-slate-600">
                          {x.ultima && `Última: ${fecha(x.ultima)}`}
                          {x.auto && x.ultima === x.auto && ' (del expediente)'}
                          {x.proxima && ` · próxima: ${fecha(x.proxima)}`}
                        </span>
                      </div>
                      <details className="mt-1">
                        <summary className="cursor-pointer text-xs text-sky-700">Registrar{x.registros.length > 0 && ` · historial (${x.registros.length})`}</summary>
                        <div className="mt-2 space-y-2 pl-2">
                          {x.registros.map((g) => (
                            <form key={g.id} action={borrarPrevencion.bind(null, p.id)} className="flex items-center gap-2 text-xs text-slate-600">
                              <input type="hidden" name="id" value={g.id} />
                              {fecha(g.fecha)}
                              {g.nota && ` · ${g.nota}`}
                              <button className="text-red-700 hover:underline">Borrar</button>
                            </form>
                          ))}
                          <FormAccion accion={registrarPrevencion.bind(null, p.id)} boton="Registrar" variante="secundario" className="flex flex-wrap items-end gap-2">
                            <input type="hidden" name="clave" value={x.regla.clave} />
                            <label className="text-xs text-slate-600">
                              Fecha
                              <input type="date" name="fecha" required max={hoyLocal()} defaultValue={hoyLocal()} className={claseCampo} />
                            </label>
                            <label className="min-w-48 flex-1 text-xs text-slate-600">
                              Nota (resultado, lote, lugar)
                              <input name="nota" className={claseCampo} />
                            </label>
                          </FormAccion>
                        </div>
                      </details>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
            <p className="text-xs text-slate-500">
              Basado en la Cartilla Nacional de Salud y las NOM-014, 015, 030, 037 y 041. La toma de presión, la glucosa, los lípidos y la albúmina en orina se dan por hechos con los
              signos de las consultas y los resultados capturados.
            </p>
          </section>
        )}
      </Pagina>
    </>
  )
}
