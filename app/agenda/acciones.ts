'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { crearClienteServidor } from '@/lib/supabase/server'
import { exigirConsultorio } from '@/lib/contexto'
import { traducirError } from '@/lib/errores'
import { SIGNOS } from '@/lib/consultorio'
import { DESFASE } from '@/lib/formato'
import type { Resultado } from '@/components/FormAccion'

const t = (d: FormData, k: string) => String(d.get(k) ?? '').trim()

export async function datosPaciente(d: FormData) {
  const fn = t(d, 'fecha_nacimiento')
  const curp = t(d, 'curp').toUpperCase()
  return {
    nombre: t(d, 'nombre'),
    apellidos: t(d, 'apellidos'),
    sexo: t(d, 'sexo'),
    fecha_nacimiento: fn || null,
    curp: curp || null,
    telefono: t(d, 'telefono') || null,
    correo: t(d, 'correo').toLowerCase() || null,
    direccion: t(d, 'direccion') || null,
    alergias: t(d, 'alergias') || null,
    tipo_sangre: t(d, 'tipo_sangre') || null,
    notas_admin: t(d, 'notas_admin') || null,
  }
}

export async function validarPaciente(p: Awaited<ReturnType<typeof datosPaciente>>) {
  if (!p.nombre || !p.apellidos) return 'Escribe nombre y apellidos del paciente.'
  if (p.sexo !== 'H' && p.sexo !== 'M') return 'Indica el sexo del paciente.'
  if (p.curp && p.curp.length !== 18) return 'La CURP tiene 18 caracteres.'
  return null
}

async function crearCita(medico: { id: string; duracion_min: number }, paciente: string, d: FormData) {
  const supabase = await crearClienteServidor()
  const fecha = t(d, 'fecha')
  const hora = t(d, 'hora')
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha) || !/^\d{2}:\d{2}$/.test(hora)) return { error: 'Indica fecha y hora de la cita.' }
  const inicio = new Date(`${fecha}T${hora}:00${DESFASE}`)
  const duracion = Number(t(d, 'duracion')) || medico.duracion_min
  const fin = new Date(inicio.getTime() + duracion * 60000)
  const { count } = await supabase.from('cita').select('id', { count: 'exact', head: true }).eq('paciente_id', paciente).eq('estado', 'atendida')
  const { error } = await supabase.from('cita').insert({
    medico_id: medico.id,
    paciente_id: paciente,
    inicio: inicio.toISOString(),
    fin: fin.toISOString(),
    tipo: (count ?? 0) > 0 ? 'subsecuente' : 'primera',
    motivo: t(d, 'motivo') || null,
  })
  if (error) return { error: traducirError(error.message) }
  return { fecha }
}

export async function agendar(_p: Resultado, d: FormData): Promise<Resultado> {
  const { medico } = await exigirConsultorio()
  const r = await crearCita(medico, t(d, 'paciente'), d)
  if ('error' in r) return { error: r.error }
  revalidatePath('/agenda')
  redirect(`/agenda?fecha=${r.fecha}`)
}

export async function pacienteNuevoYCita(_p: Resultado, d: FormData): Promise<Resultado> {
  const { medico } = await exigirConsultorio()
  const supabase = await crearClienteServidor()
  const p = await datosPaciente(d)
  const malo = await validarPaciente(p)
  if (malo) return { error: malo }
  const { data, error } = await supabase.from('paciente').insert({ medico_id: medico.id, ...p }).select('id').single()
  if (error) return { error: traducirError(error.message) }
  const r = await crearCita(medico, data.id, d)
  if ('error' in r) return { error: `El paciente quedó registrado, pero la cita no: ${r.error}` }
  revalidatePath('/agenda')
  redirect(`/agenda?fecha=${r.fecha}`)
}

const PERMITIDOS: Record<string, string[]> = {
  confirmada: ['agendada'],
  en_espera: ['agendada', 'confirmada'],
  cancelada: ['agendada', 'confirmada', 'en_espera'],
  no_asistio: ['agendada', 'confirmada'],
}

export async function cambiarEstado(d: FormData) {
  await exigirConsultorio()
  const supabase = await crearClienteServidor()
  const estado = t(d, 'estado')
  if (!PERMITIDOS[estado]) return
  await supabase
    .from('cita')
    .update({ estado, motivo_cancelacion: estado === 'cancelada' ? t(d, 'motivo') || 'Sin motivo' : null })
    .eq('id', t(d, 'id'))
    .in('estado', PERMITIDOS[estado])
  revalidatePath('/agenda')
}

export async function guardarSignos(_p: Resultado, d: FormData): Promise<Resultado> {
  await exigirConsultorio()
  const supabase = await crearClienteServidor()
  const signos: Record<string, string> = {}
  for (const [k] of SIGNOS) {
    const v = t(d, k).replace(',', '.')
    if (!v) continue
    if (k === 'ta' ? !/^\d{2,3}\/\d{2,3}$/.test(v) : !/^\d+(\.\d+)?$/.test(v)) return { error: `Revisa el valor de ${k === 'ta' ? 'TA (ej. 120/80)' : k}.` }
    signos[k] = v
  }
  const { error } = await supabase.from('cita').update({ signos }).eq('id', t(d, 'id')).in('estado', ['agendada', 'confirmada', 'en_espera', 'en_consulta'])
  if (error) return { error: traducirError(error.message) }
  revalidatePath('/agenda')
  revalidatePath(`/cita/${t(d, 'id')}`)
  return { ok: 'Signos guardados.' }
}
