import Link from 'next/link'
import { exigirMedico } from '@/lib/contexto'
import { crearClienteServidor } from '@/lib/supabase/server'
import { Encabezado, Pagina } from '@/components/Encabezado'
import { fecha, hoyLocal, sumarDias } from '@/lib/formato'
import { claseTarjeta } from '@/lib/estilos'

export const dynamic = 'force-dynamic'

type Ind = {
  citas: number
  atendidas: number
  canceladas: number
  no_asistio: number
  canceladas_paciente: number
  confirmadas_paciente: number
  primera_vez: number
  pacientes_atendidos: number
  pacientes_nuevos: number
  pacientes_recurrentes: number
  pacientes_registrados: number
  horarios_disponibles: number
  recetas: number
  ordenes: number
  resultados_compartidos: number
  diagnosticos: { clave: string; nombre: string; n: number }[]
  semanas: { semana: string; atendidas: number; perdidas: number }[]
}

const COLOR = { atendidas: '#0369a1', perdidas: '#d97706' }

function periodo(clave: string, hoy: string) {
  const mes = hoy.slice(0, 8) + '01'
  const finMesPasado = sumarDias(mes, -1)
  switch (clave) {
    case 'mes_pasado':
      return { desde: finMesPasado.slice(0, 8) + '01', hasta: finMesPasado, texto: 'Mes pasado' }
    case '3meses':
      return { desde: sumarDias(hoy, -89), hasta: hoy, texto: 'Últimos 3 meses' }
    case 'anio':
      return { desde: hoy.slice(0, 5) + '01-01', hasta: hoy, texto: 'Este año' }
    default:
      return { desde: mes, hasta: hoy, texto: 'Este mes' }
  }
}

const pct = (a: number, b: number) => (b > 0 ? `${Math.round((a / b) * 100)}%` : '—')

// Barras agrupadas por semana: atendidas y perdidas (canceladas + no asistió)
function Barras({ semanas }: { semanas: Ind['semanas'] }) {
  if (semanas.length === 0) return <p className="text-sm text-slate-500">Sin citas en el periodo.</p>
  const W = Math.max(360, semanas.length * 52)
  const H = 170
  const m = { i: 30, d: 8, a: 10, b: 24 }
  const max = Math.max(1, ...semanas.flatMap((s) => [s.atendidas, s.perdidas]))
  const banda = (W - m.i - m.d) / semanas.length
  const barra = Math.min(18, (banda - 10) / 2)
  const y = (v: number) => m.a + (1 - v / max) * (H - m.a - m.b)
  const pasos = max <= 4 ? Array.from({ length: max + 1 }, (_, i) => i) : [0, Math.round(max / 2), max]
  const rect = (x: number, v: number, color: string, titulo: string) => {
    const alto = H - m.b - y(v)
    if (v === 0) return null
    const r = Math.min(4, alto)
    return (
      <path d={`M${x},${H - m.b} v${-(alto - r)} q0,${-r} ${r},${-r} h${barra - 2 * r} q${r},0 ${r},${r} v${alto - r} z`} fill={color}>
        <title>{titulo}</title>
      </path>
    )
  }
  return (
    <div className="overflow-x-auto">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full min-w-[360px]" role="img" aria-label="Citas atendidas y perdidas por semana">
        {pasos.map((v) => (
          <g key={v}>
            <line x1={m.i} x2={W - m.d} y1={y(v)} y2={y(v)} stroke="#e2e8f0" strokeWidth="1" />
            <text x={m.i - 6} y={y(v) + 3} textAnchor="end" fontSize="10" fill="#64748b">
              {v}
            </text>
          </g>
        ))}
        {semanas.map((s, i) => {
          const x0 = m.i + i * banda + (banda - 2 * barra - 2) / 2
          return (
            <g key={s.semana}>
              {rect(x0, s.atendidas, COLOR.atendidas, `Semana del ${fecha(s.semana)}: ${s.atendidas} atendidas`)}
              {rect(x0 + barra + 2, s.perdidas, COLOR.perdidas, `Semana del ${fecha(s.semana)}: ${s.perdidas} canceladas o no asistió`)}
              <text x={m.i + i * banda + banda / 2} y={H - 8} textAnchor="middle" fontSize="10" fill="#64748b">
                {s.semana.slice(8, 10)}/{s.semana.slice(5, 7)}
              </text>
            </g>
          )
        })}
      </svg>
    </div>
  )
}

function Tile({ titulo, valor, detalle }: { titulo: string; valor: string | number; detalle?: string }) {
  return (
    <div className={`${claseTarjeta} space-y-1`}>
      <p className="text-xs font-medium text-slate-600">{titulo}</p>
      <p className="text-2xl font-bold text-slate-900">{valor}</p>
      {detalle && <p className="text-xs text-slate-500">{detalle}</p>}
    </div>
  )
}

export default async function Indicadores({ searchParams }: { searchParams: Promise<{ p?: string }> }) {
  const ctx = await exigirMedico()
  const { p } = await searchParams
  const clave = p ?? 'mes'
  const per = periodo(clave, hoyLocal())
  const supabase = await crearClienteServidor()
  const { data, error } = await supabase.rpc('indicadores', { p_desde: per.desde, p_hasta: per.hasta })
  const d = data as Ind | null


  return (
    <>
      <Encabezado ctx={ctx} activo="indicadores" />
      <Pagina>
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="mr-auto text-2xl font-semibold">Indicadores del consultorio</h1>
          <nav className="flex overflow-hidden rounded-md border border-slate-300" aria-label="Periodo">
            {[
              ['mes', 'Este mes'],
              ['mes_pasado', 'Mes pasado'],
              ['3meses', '3 meses'],
              ['anio', 'Este año'],
            ].map(([k, t]) => (
              <Link key={k} href={`/indicadores?p=${k}`} aria-current={clave === k ? 'page' : undefined} className={`px-3 py-1.5 text-sm ${clave === k ? 'bg-sky-700 text-white' : 'bg-white hover:bg-slate-50'}`}>
                {t}
              </Link>
            ))}
          </nav>
        </div>
        <p className="text-sm text-slate-600">
          {per.texto}: del {fecha(per.desde)} al {fecha(per.hasta)}
        </p>
        {error || !d ? (
          <p className={`${claseTarjeta} text-sm text-red-700`}>No se pudieron calcular los indicadores.</p>
        ) : (
          <>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4" data-indicadores>
              <Tile titulo="Consultas atendidas" valor={d.atendidas} detalle={`${d.primera_vez} de primera vez`} />
              <Tile titulo="Pacientes atendidos" valor={d.pacientes_atendidos} detalle={`${d.pacientes_nuevos} nuevos · ${d.pacientes_recurrentes} recurrentes`} />
              <Tile titulo="Ocupación de la agenda" valor={pct(d.citas, d.horarios_disponibles)} detalle={`${d.citas} citas en ${d.horarios_disponibles} horarios de consulta`} />
              <Tile titulo="Inasistencia" valor={pct(d.no_asistio, d.citas)} detalle={`${d.no_asistio} no asistieron · ${d.canceladas} cancelaron`} />
              <Tile titulo="Confirmaron por WhatsApp" valor={d.confirmadas_paciente} detalle={`${d.canceladas_paciente} cancelaron por WhatsApp`} />
              <Tile titulo="Recetas" valor={d.recetas} detalle={`${d.ordenes} órdenes de estudio`} />
              <Tile titulo="Resultados compartidos" valor={d.resultados_compartidos} detalle="enlaces enviados a pacientes" />
              <Tile titulo="Pacientes registrados" valor={d.pacientes_registrados} detalle="altas nuevas en el periodo" />
            </div>
            <section className={`${claseTarjeta} space-y-2`}>
              <div className="flex flex-wrap items-center gap-3">
                <h2 className="mr-auto font-semibold">Citas por semana</h2>
                <span className="flex items-center gap-1 text-xs text-slate-600">
                  <span className="h-2.5 w-2.5 rounded-sm" style={{ background: COLOR.atendidas }} /> Atendidas
                </span>
                <span className="flex items-center gap-1 text-xs text-slate-600">
                  <span className="h-2.5 w-2.5 rounded-sm" style={{ background: COLOR.perdidas }} /> Canceladas o no asistió
                </span>
              </div>
              <Barras semanas={d.semanas} />
              {d.semanas.length > 0 && (
                <details className="text-sm">
                  <summary className="cursor-pointer text-xs text-sky-700">Ver como tabla</summary>
                  <table className="mt-2 w-full text-left text-xs">
                    <thead>
                      <tr className="text-slate-500">
                        <th className="py-1">Semana del</th>
                        <th>Atendidas</th>
                        <th>Canceladas o no asistió</th>
                      </tr>
                    </thead>
                    <tbody>
                      {d.semanas.map((s) => (
                        <tr key={s.semana} className="border-t border-slate-100">
                          <td className="py-1">{fecha(s.semana)}</td>
                          <td>{s.atendidas}</td>
                          <td>{s.perdidas}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </details>
              )}
            </section>
            <section className={`${claseTarjeta} space-y-2`}>
              <h2 className="font-semibold">Diagnósticos más frecuentes</h2>
              {d.diagnosticos.length === 0 ? (
                <p className="text-sm text-slate-500">Sin notas firmadas en el periodo.</p>
              ) : (
                <ol className="space-y-1 text-sm">
                  {d.diagnosticos.map((x) => (
                    <li key={x.clave} className="flex items-center gap-2">
                      <span className="w-14 font-mono text-xs font-semibold">{x.clave}</span>
                      <span className="flex-1">{x.nombre}</span>
                      <span className="font-medium">{x.n}</span>
                    </li>
                  ))}
                </ol>
              )}
            </section>
          </>
        )}
      </Pagina>
    </>
  )
}
