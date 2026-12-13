import { notFound } from 'next/navigation'
import { exigirMedico } from '@/lib/contexto'
import { crearClienteServidor } from '@/lib/supabase/server'
import { Encabezado, Pagina } from '@/components/Encabezado'
import { CabezaPaciente } from '@/components/CabezaPaciente'
import { ResultadoForm } from '@/components/ResultadoForm'
import { CompartirResultados } from '@/components/CompartirResultados'
import { Semaforo } from '@/components/Grafica'
import { guardarResultado, crearEnlace, revocarEnlace } from './acciones'
import { ANALITO, detectarCronicos, evaluar, ordenarValores, type Indicador } from '@/lib/clinica'
import type { Resultado } from '@/lib/seguimiento'
import type { Paciente } from '@/lib/consultorio'
import { ahora, fecha, fechaHora, hoyLocal } from '@/lib/formato'
import { claseTarjeta } from '@/lib/estilos'

export const dynamic = 'force-dynamic'

const CON_META = new Set(['glucosa', 'hba1c', 'ldl', 'trigliceridos', 'hdl', 'tfg', 'acr'])

export default async function Resultados({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const ctx = await exigirMedico()
  const supabase = await crearClienteServidor()
  const { data: p } = await supabase.from('paciente').select('*').eq('id', id).eq('medico_id', ctx.medico.id).maybeSingle<Paciente>()
  if (!p) notFound()
  await supabase.rpc('registrar_lectura', { p_paciente: p.id })
  const [{ data: rs }, { data: ords }, { data: enl }, { data: notas }] = await Promise.all([
    supabase.from('resultado').select('*').eq('paciente_id', id).order('fecha', { ascending: false }).order('creado_en', { ascending: false }),
    supabase.from('orden_estudio').select('id, folio, estudios').eq('paciente_id', id).is('anulada_en', null).order('creada_en', { ascending: false }).limit(20),
    supabase.from('enlace_paciente').select('id, creado_en, expira_en, revocado_en, accesos, ultimo_acceso, resultados').eq('paciente_id', id).order('creado_en', { ascending: false }).limit(20),
    supabase.from('nota').select('diagnosticos').eq('paciente_id', id).eq('estado', 'firmada'),
  ])
  const resultados = (rs ?? []) as Resultado[]
  const c = detectarCronicos((notas ?? []).flatMap((n) => (n.diagnosticos as { clave: string }[]).map((d) => d.clave)))
  const paths = resultados.filter((r) => r.archivo_path).map((r) => r.archivo_path!)
  const firmas = paths.length ? ((await supabase.storage.from('resultados').createSignedUrls(paths, 900)).data ?? []) : []
  const urlDe = (path: string | null) => (path ? firmas.find((f) => f.path === path)?.signedUrl : null)
  const masReciente = resultados[0]?.fecha
  const ahoraMs = ahora()
  const formOrdenes = (ords ?? []) as { id: string; folio: string; estudios: { nombre: string }[] }[]

  return (
    <>
      <Encabezado ctx={ctx} activo="pacientes" />
      <Pagina>
        <CabezaPaciente p={p} activa="resultados" esMedico />
        <div className="grid gap-4 lg:grid-cols-[3fr_2fr]">
          <div className="space-y-4">
            <section className={`${claseTarjeta} space-y-3`}>
              <h2 className="font-semibold">Agregar resultado</h2>
              <ResultadoForm accion={guardarResultado.bind(null, p.id)} medicoId={ctx.medico.id} pacienteId={p.id} hoy={hoyLocal()} ordenes={formOrdenes} />
            </section>
            <section className="space-y-3">
              <h2 className="font-semibold">Resultados ({resultados.length})</h2>
              {resultados.length === 0 && <p className={`${claseTarjeta} text-sm text-slate-500`}>Aún no hay resultados.</p>}
              {resultados.map((r) => {
                const url = urlDe(r.archivo_path)
                return (
                  <article key={r.id} className={`${claseTarjeta} space-y-2`} data-resultado={r.id}>
                    <div className="flex flex-wrap items-baseline gap-2">
                      <span className="font-mono text-sm">{fecha(r.fecha)}</span>
                      <h3 className="font-semibold">{r.estudio}</h3>
                      {url && (
                        <a href={url} target="_blank" rel="noopener noreferrer" className="ml-auto text-sm text-sky-700 hover:underline">
                          Ver archivo ({r.archivo_tipo === 'application/pdf' ? 'PDF' : 'foto'})
                        </a>
                      )}
                    </div>
                    {Object.keys(r.valores).length > 0 && (
                      <p className="flex flex-wrap gap-1.5">
                        {ordenarValores(r.valores).map(([k, v]) => {
                          const a = ANALITO[k]
                          const texto = `${a?.nombre ?? k} ${v} ${a?.unidad ?? ''}`
                          return CON_META.has(k) && (p.sexo || k !== 'hdl') ? (
                            <Semaforo key={k} s={evaluar(k as Indicador, v, c, p.sexo ?? 'H').s}>
                              {texto}
                            </Semaforo>
                          ) : (
                            <span key={k} className="rounded-full bg-slate-100 px-2 py-0.5 text-xs">
                              {texto}
                            </span>
                          )
                        })}
                      </p>
                    )}
                    {r.interpretacion && <p className="text-sm text-slate-700">{r.interpretacion}</p>}
                    <details>
                      <summary className="cursor-pointer text-xs text-sky-700">Corregir</summary>
                      <div className="mt-2">
                        <ResultadoForm
                          accion={guardarResultado.bind(null, p.id)}
                          medicoId={ctx.medico.id}
                          pacienteId={p.id}
                          hoy={hoyLocal()}
                          ordenes={formOrdenes}
                          inicial={{ id: r.id, fecha: r.fecha, estudio: r.estudio, valores: r.valores, interpretacion: r.interpretacion, orden_id: r.orden_id, archivo_nombre: r.archivo_nombre }}
                        />
                      </div>
                    </details>
                  </article>
                )
              })}
            </section>
          </div>

          <aside className="space-y-4">
            <section className={`${claseTarjeta} space-y-3`}>
              <h2 className="font-semibold">Compartir con el paciente</h2>
              {resultados.length === 0 ? (
                <p className="text-sm text-slate-500">Primero agrega un resultado.</p>
              ) : (
                <>
                  <p className="text-sm text-slate-600">
                    El paciente abre un enlace personal, sin cuenta ni contraseña, y ve los resultados que marques, tu interpretación y los archivos. Vence solo y puedes revocarlo.
                  </p>
                  <CompartirResultados
                    accion={crearEnlace.bind(null, p.id)}
                    resultados={resultados.slice(0, 30).map((r) => ({ id: r.id, texto: `${fecha(r.fecha)} · ${r.estudio}`, marcado: r.fecha === masReciente }))}
                  />
                </>
              )}
            </section>
            {(enl ?? []).length > 0 && (
              <section className={`${claseTarjeta} space-y-2`}>
                <h2 className="font-semibold">Enlaces enviados</h2>
                <ul className="divide-y divide-slate-100 text-sm">
                  {(enl ?? []).map((e) => {
                    const vigente = !e.revocado_en && new Date(e.expira_en).getTime() > ahoraMs
                    return (
                      <li key={e.id} className="space-y-0.5 py-2" data-enlace={vigente ? 'vigente' : 'cerrado'}>
                        <div className="flex flex-wrap items-center gap-2">
                          <span>{fechaHora(e.creado_en)}</span>
                          <span className="text-xs text-slate-500">
                            {e.resultados.length} {e.resultados.length === 1 ? 'resultado' : 'resultados'}
                          </span>
                          {vigente ? <Semaforo s="verde">Vigente hasta {fecha(e.expira_en)}</Semaforo> : <Semaforo s="gris">{e.revocado_en ? 'Revocado' : 'Vencido'}</Semaforo>}
                          {vigente && (
                            <form action={revocarEnlace.bind(null, p.id)} className="ml-auto">
                              <input type="hidden" name="id" value={e.id} />
                              <button className="text-xs text-red-700 hover:underline">Revocar</button>
                            </form>
                          )}
                        </div>
                        <p className="text-xs text-slate-500">
                          {e.accesos ? `Abierto ${e.accesos} ${e.accesos === 1 ? 'vez' : 'veces'}, la última el ${fechaHora(e.ultimo_acceso)}` : 'El paciente aún no lo abre'}
                        </p>
                      </li>
                    )
                  })}
                </ul>
              </section>
            )}
          </aside>
        </div>
      </Pagina>
    </>
  )
}
