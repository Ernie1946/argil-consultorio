import Link from 'next/link'
import { exigirConsultorio } from '@/lib/contexto'
import { crearClienteServidor } from '@/lib/supabase/server'
import { Encabezado, Pagina } from '@/components/Encabezado'
import { FormAccion } from '@/components/FormAccion'
import { FormConDuplicados } from '@/components/FormConDuplicados'
import { CamposPaciente } from '@/components/CamposPaciente'
import { agendar, pacienteNuevoYCita } from '../acciones'
import { claseCampo, claseEtiqueta, claseTarjeta } from '@/lib/estilos'
import { edad, fechaLarga, hoyLocal } from '@/lib/formato'

export const dynamic = 'force-dynamic'

function CamposCita({ fecha, hora, duracion }: { fecha: string; hora: string; duracion: number }) {
  return (
    <div className="grid gap-2 sm:grid-cols-4">
      <label className={claseEtiqueta}>
        Fecha
        <input type="date" name="fecha" required defaultValue={fecha} className={claseCampo} />
      </label>
      <label className={claseEtiqueta}>
        Hora
        <input type="time" name="hora" required defaultValue={hora} step={300} className={claseCampo} />
      </label>
      <label className={claseEtiqueta}>
        Duración (min)
        <input type="number" name="duracion" min={10} max={180} step={5} defaultValue={duracion} className={claseCampo} />
      </label>
      <label className={claseEtiqueta}>
        Motivo
        <input name="motivo" placeholder="Control, dolor, revisión de estudios…" className={claseCampo} />
      </label>
    </div>
  )
}

export default async function NuevaCita({ searchParams }: { searchParams: Promise<{ fecha?: string; hora?: string; q?: string; paciente?: string }> }) {
  const ctx = await exigirConsultorio()
  const sp = await searchParams
  const fecha = sp.fecha && /^\d{4}-\d{2}-\d{2}$/.test(sp.fecha) ? sp.fecha : hoyLocal()
  const hora = sp.hora && /^\d{2}:\d{2}$/.test(sp.hora) ? sp.hora : '09:00'
  const q = (sp.q ?? '').trim()
  const supabase = await crearClienteServidor()
  let lista: { id: string; nombre: string; apellidos: string; expediente: string; fecha_nacimiento: string | null; telefono: string | null }[] = []
  if (sp.paciente) {
    const { data } = await supabase.from('paciente').select('id, nombre, apellidos, expediente, fecha_nacimiento, telefono').eq('id', sp.paciente).eq('medico_id', ctx.medico.id)
    lista = data ?? []
  } else if (q.length >= 2) {
    const { data } = await supabase
      .from('paciente')
      .select('id, nombre, apellidos, expediente, fecha_nacimiento, telefono')
      .eq('medico_id', ctx.medico.id)
      .eq('activo', true)
      .ilike('busqueda', `%${q.toLowerCase().replace(/[%_]/g, '')}%`)
      .order('apellidos')
      .limit(15)
    lista = data ?? []
  }

  return (
    <>
      <Encabezado ctx={ctx} activo="agenda" />
      <Pagina>
        <div className="flex items-center gap-2">
          <h1 className="text-2xl font-semibold">Nueva cita</h1>
          <span className="text-sm text-slate-500 first-letter:uppercase">
            {fechaLarga(fecha)} · {hora}
          </span>
          <Link href={`/agenda?fecha=${fecha}`} className="ml-auto text-sm text-sky-700 hover:underline">
            ← Volver a la agenda
          </Link>
        </div>

        <section className={`${claseTarjeta} space-y-3`}>
          <h2 className="font-semibold">Paciente registrado</h2>
          <form className="flex gap-2">
            <input type="hidden" name="fecha" value={fecha} />
            <input type="hidden" name="hora" value={hora} />
            <input name="q" defaultValue={q} placeholder="Nombre, apellido, expediente o teléfono" aria-label="Buscar paciente" className={claseCampo} />
            <button className="mt-1 rounded-lg border border-slate-300 bg-white px-4 text-sm hover:bg-slate-50">Buscar</button>
          </form>
          {q.length >= 2 && lista.length === 0 && <p className="text-sm text-slate-500">No hay pacientes con “{q}”. Regístralo abajo.</p>}
          {lista.map((p) => (
            <details key={p.id} open={lista.length === 1} className="rounded-lg border border-slate-200 p-3">
              <summary className="cursor-pointer text-sm">
                <span className="font-medium">
                  {p.nombre} {p.apellidos}
                </span>{' '}
                <span className="text-slate-500">
                  · {p.expediente}
                  {edad(p.fecha_nacimiento) !== null && ` · ${edad(p.fecha_nacimiento)} años`}
                  {p.telefono && ` · ${p.telefono}`}
                </span>
              </summary>
              <FormAccion accion={agendar} boton="Agendar cita" className="mt-3 space-y-2">
                <input type="hidden" name="paciente" value={p.id} />
                <CamposCita fecha={fecha} hora={hora} duracion={ctx.medico.duracion_min} />
              </FormAccion>
            </details>
          ))}
        </section>

        <section className={`${claseTarjeta} space-y-3`}>
          <h2 className="font-semibold">Paciente nuevo</h2>
          <p className="text-sm text-slate-600">Por teléfono basta con el nombre y el WhatsApp; los demás datos se completan cuando llegue.</p>
          <FormConDuplicados accion={pacienteNuevoYCita} boton="Registrar y agendar" destino={{ tipo: 'agenda', fecha, hora }}>
            <CamposPaciente completo={false} rapido />
            <CamposCita fecha={fecha} hora={hora} duracion={ctx.medico.duracion_min} />
          </FormConDuplicados>
        </section>
      </Pagina>
    </>
  )
}
