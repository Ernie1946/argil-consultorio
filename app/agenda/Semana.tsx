import Link from 'next/link'
import { crearClienteServidor } from '@/lib/supabase/server'
import { Encabezado, Pagina } from '@/components/Encabezado'
import { ESTADO_CITA, DIAS, huecosDelDia } from '@/lib/consultorio'
import type { Contexto } from '@/lib/contexto'
import type { Medico } from '@/lib/consultorio'
import { ahora, DESFASE, fechaLocalDe, horaLocal, hoyLocal, sumarDias } from '@/lib/formato'
import { Vistas, type Fila } from './comun'

const PUNTO: Record<string, string> = {
  agendada: 'bg-slate-400',
  confirmada: 'bg-sky-500',
  en_espera: 'bg-amber-400',
  en_consulta: 'bg-violet-500',
  atendida: 'bg-emerald-500',
  cancelada: 'bg-slate-300',
  no_asistio: 'bg-red-500',
}

// Agenda de lunes a domingo: citas y huecos libres de cada día
export async function Semana({ ctx, dia }: { ctx: Contexto & { medico: Medico }; dia: string }) {
  const m = ctx.medico
  const hoy = hoyLocal()
  const desdeLunes = (new Date(`${dia}T12:00:00Z`).getUTCDay() + 6) % 7
  const lunes = sumarDias(dia, -desdeLunes)
  const supabase = await crearClienteServidor()
  const { data } = await supabase
    .from('cita')
    .select('*, paciente:paciente_id (id, nombre, apellidos, sexo, expediente, fecha_nacimiento, telefono)')
    .eq('medico_id', m.id)
    .gte('inicio', new Date(`${lunes}T00:00:00${DESFASE}`).toISOString())
    .lt('inicio', new Date(`${sumarDias(lunes, 7)}T00:00:00${DESFASE}`).toISOString())
    .order('inicio')
  const citas = (data ?? []) as Fila[]
  const dias = Array.from({ length: 7 }, (_, i) => sumarDias(lunes, i))
  const fmt = (f: string, o: Intl.DateTimeFormatOptions) => new Date(`${f}T12:00:00Z`).toLocaleDateString('es-MX', { timeZone: 'UTC', ...o })
  const activas = citas.filter((c) => c.estado !== 'cancelada').length

  return (
    <>
      <Encabezado ctx={ctx} activo="agenda" />
      <Pagina>
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="mr-auto text-2xl font-semibold">
            Semana del {fmt(lunes, { day: 'numeric', month: 'long' })} al {fmt(dias[6], { day: 'numeric', month: 'long', year: 'numeric' })}
          </h1>
          <Vistas dia={dia} activa="semana" />
          <Link href={`/agenda?fecha=${sumarDias(lunes, -7)}&vista=semana`} className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm hover:bg-slate-50" aria-label="Semana anterior">
            ←
          </Link>
          {!dias.includes(hoy) && (
            <Link href={`/agenda?fecha=${hoy}&vista=semana`} className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm hover:bg-slate-50">
              Esta semana
            </Link>
          )}
          <Link href={`/agenda?fecha=${sumarDias(lunes, 7)}&vista=semana`} className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm hover:bg-slate-50" aria-label="Semana siguiente">
            →
          </Link>
        </div>
        <p className="text-sm text-slate-600">{activas} citas esta semana</p>
        <div className="grid gap-2 md:grid-cols-7">
          {dias.map((f, i) => {
            const delDia = citas.filter((c) => fechaLocalDe(c.inicio) === f)
            const ocupadas = new Set(delDia.filter((c) => !['cancelada', 'no_asistio'].includes(c.estado)).map((c) => horaLocal(c.inicio)))
            const horaAhora = horaLocal(new Date(ahora()).toISOString())
            const libres = f < hoy ? [] : huecosDelDia(m.horario[String(i + 1)], m.duracion_min).filter((h) => !ocupadas.has(h) && (f > hoy || h > horaAhora))
            return (
              <section key={f} className={`min-h-24 rounded-xl border bg-white p-2 ${f === hoy ? 'border-sky-500 ring-1 ring-sky-500' : 'border-slate-200'}`} data-dia={f}>
                <Link href={`/agenda?fecha=${f}`} className="mb-1 block text-sm font-semibold hover:text-sky-800">
                  {DIAS[i + 1].slice(0, 3)} {Number(f.slice(8))}
                  {f === hoy && <span className="ml-1 text-xs font-normal text-sky-700">hoy</span>}
                </Link>
                <ul className="space-y-1">
                  {delDia.map((c) => (
                    <li key={c.id}>
                      <Link
                        href={`/agenda?fecha=${f}`}
                        title={`${ESTADO_CITA[c.estado].texto}${c.motivo ? ' · ' + c.motivo : ''}`}
                        className={`flex items-center gap-1 rounded px-1 py-0.5 text-xs hover:bg-slate-100 ${c.estado === 'cancelada' ? 'text-slate-400 line-through' : ''}`}
                      >
                        <span className={`h-2 w-2 shrink-0 rounded-full ${PUNTO[c.estado]}`} aria-hidden />
                        <span className="font-mono">{horaLocal(c.inicio)}</span>
                        <span className="truncate">
                          {c.paciente.nombre} {c.paciente.apellidos}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
                {libres.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1" aria-label="Horarios libres">
                    {libres.map((h) => (
                      <Link key={h} href={`/agenda/nueva?fecha=${f}&hora=${h}`} className="rounded border border-dashed border-slate-300 px-1 text-[11px] text-slate-500 hover:border-sky-500 hover:text-sky-700">
                        {h}
                      </Link>
                    ))}
                  </div>
                )}
                {delDia.length === 0 && libres.length === 0 && <p className="text-xs text-slate-400">Sin consulta</p>}
              </section>
            )
          })}
        </div>
        <p className="flex flex-wrap gap-3 text-xs text-slate-500">
          {Object.entries(PUNTO).map(([k, c]) => (
            <span key={k} className="flex items-center gap-1">
              <span className={`h-2 w-2 rounded-full ${c}`} /> {ESTADO_CITA[k].texto}
            </span>
          ))}
          <span>· Los recuadros punteados son horarios libres: clic para agendar.</span>
        </p>
      </Pagina>
    </>
  )
}
