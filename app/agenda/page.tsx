import Link from 'next/link'
import { exigirConsultorio } from '@/lib/contexto'
import { crearClienteServidor } from '@/lib/supabase/server'
import { Encabezado, Pagina } from '@/components/Encabezado'
import { FormSignos } from '@/components/FormSignos'
import { BotonWhatsApp } from '@/components/BotonWhatsApp'
import { Semana } from './Semana'
import { Vistas, type Fila } from './comun'
import { cambiarEstado, guardarSignos, prepararWhatsApp } from './acciones'
import { ESTADO_CITA, faltanDatos, huecosDelDia, resumenSignos } from '@/lib/consultorio'
import { ahora, DESFASE, edad, fechaLarga, horaLocal, hoyLocal, sumarDias } from '@/lib/formato'
import { claseTarjeta } from '@/lib/estilos'

export const dynamic = 'force-dynamic'


export default async function Agenda({ searchParams }: { searchParams: Promise<{ fecha?: string; vista?: string }> }) {
  const ctx = await exigirConsultorio()
  const m = ctx.medico
  const sp = await searchParams
  const hoy = hoyLocal()
  const dia = sp.fecha && /^\d{4}-\d{2}-\d{2}$/.test(sp.fecha) ? sp.fecha : hoy
  if (sp.vista === 'semana') return <Semana ctx={ctx} dia={dia} />
  const supabase = await crearClienteServidor()
  const { data } = await supabase
    .from('cita')
    .select('*, paciente:paciente_id (id, nombre, apellidos, sexo, expediente, fecha_nacimiento, telefono)')
    .eq('medico_id', m.id)
    .gte('inicio', new Date(`${dia}T00:00:00${DESFASE}`).toISOString())
    .lt('inicio', new Date(`${sumarDias(dia, 1)}T00:00:00${DESFASE}`).toISOString())
    .order('inicio')
  const citas = (data ?? []) as Fila[]

  const diaSemana = ((new Date(`${dia}T12:00:00Z`).getUTCDay() + 6) % 7) + 1
  const huecos = huecosDelDia(m.horario[String(diaSemana)], m.duracion_min)
  const ocupadas = new Set(citas.filter((c) => !['cancelada', 'no_asistio'].includes(c.estado)).map((c) => horaLocal(c.inicio)))
  const filas: { hora: string; cita?: Fila }[] = [
    ...citas.map((c) => ({ hora: horaLocal(c.inicio), cita: c })),
    ...huecos.filter((h) => !ocupadas.has(h)).map((h): { hora: string; cita?: Fila } => ({ hora: h })),
  ].sort((a, b) => a.hora.localeCompare(b.hora) || (a.cita ? -1 : 1))
  const pasado = dia < hoy
  const yaPaso = (h: string) => pasado || (dia === hoy && h <= horaLocal(new Date(ahora()).toISOString()))
  const cuenta = (e: string[]) => citas.filter((c) => e.includes(c.estado)).length

  return (
    <>
      <Encabezado ctx={ctx} activo="agenda" />
      <Pagina>
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="mr-auto text-2xl font-semibold first-letter:uppercase">{fechaLarga(dia)}</h1>
          <Vistas dia={dia} activa="dia" />
          <Link href={`/agenda?fecha=${sumarDias(dia, -1)}`} className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm hover:bg-slate-50" aria-label="Día anterior">
            ←
          </Link>
          {dia !== hoy && (
            <Link href="/agenda" className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm hover:bg-slate-50">
              Hoy
            </Link>
          )}
          <Link href={`/agenda?fecha=${sumarDias(dia, 1)}`} className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm hover:bg-slate-50" aria-label="Día siguiente">
            →
          </Link>
          <form className="flex gap-1">
            <input type="date" name="fecha" defaultValue={dia} aria-label="Ir a la fecha" className="rounded-md border border-slate-300 px-2 py-1 text-sm" />
            <button className="rounded-md border border-slate-300 bg-white px-2 py-1 text-sm hover:bg-slate-50">Ir</button>
          </form>
          <Link href={`/agenda/nueva?fecha=${dia}`} className="rounded-md bg-sky-700 px-3 py-1.5 text-sm font-medium text-white hover:bg-sky-800">
            + Cita
          </Link>
        </div>

        <p className="text-sm text-slate-600">
          {citas.length - cuenta(['cancelada'])} citas · {cuenta(['en_espera'])} en sala de espera · {cuenta(['atendida'])} atendidas
          {huecos.length === 0 && ' · Sin horario de consulta este día'}
        </p>

        <ul className={`${claseTarjeta} divide-y divide-slate-100 p-0`}>
          {filas.length === 0 && <li className="p-4 text-sm text-slate-500">No hay citas ni horario este día.</li>}
          {filas.map((f, i) =>
            f.cita ? (
              <FilaCita key={f.cita.id} c={f.cita} esMedico={ctx.es_medico} />
            ) : (
              <li key={`h${i}`} className="flex items-center gap-3 px-4 py-2 text-sm">
                <span className="w-14 font-mono text-slate-400">{f.hora}</span>
                <span className="text-slate-400">Libre</span>
                {!yaPaso(f.hora) && (
                  <Link href={`/agenda/nueva?fecha=${dia}&hora=${f.hora}`} className="ml-auto text-sky-700 hover:underline">
                    Agendar
                  </Link>
                )}
              </li>
            ),
          )}
        </ul>
      </Pagina>
    </>
  )
}

function Boton({ id, estado, texto, peligro }: { id: string; estado: string; texto: string; peligro?: boolean }) {
  return (
    <form action={cambiarEstado}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="estado" value={estado} />
      <button className={`rounded-md border px-2 py-1 text-xs ${peligro ? 'border-red-200 text-red-700 hover:bg-red-50' : 'border-slate-300 hover:bg-slate-50'}`}>{texto}</button>
    </form>
  )
}

function FilaCita({ c, esMedico }: { c: Fila; esMedico: boolean }) {
  const e = ESTADO_CITA[c.estado]
  const años = edad(c.paciente.fecha_nacimiento)
  const abierta = ['agendada', 'confirmada', 'en_espera', 'en_consulta'].includes(c.estado)
  return (
    <li className="space-y-2 px-4 py-3 text-sm" data-cita={c.id}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span className="w-14 font-mono font-semibold">{horaLocal(c.inicio)}</span>
        <Link href={`/pacientes/${c.paciente.id}`} className="font-medium text-sky-800 hover:underline">
          {c.paciente.nombre} {c.paciente.apellidos}
        </Link>
        <span className="text-xs text-slate-500">
          {c.paciente.expediente}
          {años !== null && ` · ${años} años`}
          {c.paciente.telefono && ` · ${c.paciente.telefono}`}
        </span>
        <span className="text-xs text-slate-500">{c.tipo === 'primera' ? 'Primera vez' : 'Subsecuente'}</span>
        <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${e.color}`}>{e.texto}</span>
        {c.respuesta_paciente === 'confirma' && c.estado === 'confirmada' && <span className="text-xs font-medium text-emerald-700">✓ Confirmó por WhatsApp</span>}
        {c.respuesta_paciente === 'cancela' && <span className="text-xs font-medium text-red-700">Canceló por WhatsApp</span>}
        {faltanDatos(c.paciente).length > 0 && (
          <Link href={`/pacientes/${c.paciente.id}`} className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-900 hover:underline" data-incompleto>
            Datos incompletos
          </Link>
        )}
        <div className="ml-auto flex flex-wrap gap-1">
          {['agendada', 'confirmada'].includes(c.estado) && new Date(c.inicio).getTime() > ahora() && <BotonWhatsApp accion={prepararWhatsApp.bind(null, c.id)} />}
          {c.estado === 'agendada' && <Boton id={c.id} estado="confirmada" texto="Confirmó" />}
          {['agendada', 'confirmada'].includes(c.estado) && <Boton id={c.id} estado="en_espera" texto="Llegó" />}
          {['agendada', 'confirmada'].includes(c.estado) && <Boton id={c.id} estado="no_asistio" texto="No asistió" />}
          {['agendada', 'confirmada', 'en_espera'].includes(c.estado) && <Boton id={c.id} estado="cancelada" texto="Cancelar" peligro />}
          {esMedico && ['en_espera', 'en_consulta', 'confirmada', 'agendada'].includes(c.estado) && (
            <Link href={`/cita/${c.id}`} className="rounded-md bg-sky-700 px-3 py-1 text-xs font-medium text-white hover:bg-sky-800">
              {c.estado === 'en_consulta' ? 'Continuar consulta' : 'Atender'}
            </Link>
          )}
          {esMedico && c.estado === 'atendida' && (
            <Link href={`/cita/${c.id}`} className="rounded-md border border-slate-300 px-2 py-1 text-xs hover:bg-slate-50">
              Ver consulta
            </Link>
          )}
        </div>
      </div>
      {c.motivo && <p className="pl-[4.25rem] text-slate-600">Motivo: {c.motivo}</p>}
      {c.signos && Object.keys(c.signos).length > 0 && <p className="pl-[4.25rem] text-xs text-slate-600">{resumenSignos(c.signos)}</p>}
      {abierta && ['en_espera', 'en_consulta'].includes(c.estado) && (
        <details className="pl-[4.25rem]">
          <summary className="cursor-pointer text-xs text-sky-700">Signos vitales y somatometría</summary>
          <div className="mt-2">
            <FormSignos id={c.id} signos={c.signos} accion={guardarSignos} />
          </div>
        </details>
      )}
    </li>
  )
}

