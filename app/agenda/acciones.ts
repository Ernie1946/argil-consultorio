'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { crearClienteServidor } from '@/lib/supabase/server'
import { exigirConsultorio } from '@/lib/contexto'
import { traducirError } from '@/lib/errores'
import { SIGNOS } from '@/lib/consultorio'
import { DESFASE, fechaLarga, fechaLocalDe, horaLocal } from '@/lib/formato'
import { headers } from 'next/headers'
import type { Resultado } from '@/components/FormAccion'
import { datosPaciente, validarPaciente, buscarDuplicados, type EstadoPaciente } from '@/lib/pacientes'

const t = (d: FormData, k: string) => String(d.get(k) ?? '').trim()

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

export async function pacienteNuevoYCita(_p: EstadoPaciente, d: FormData): Promise<EstadoPaciente> {
  const { medico } = await exigirConsultorio()
  const supabase = await crearClienteServidor()
  const p = datosPaciente(d)
  const malo = validarPaciente(p, 'rapido')
  if (malo) return { error: malo }
  if (d.get('forzar') !== '1') {
    const duplicados = await buscarDuplicados(supabase, medico.id, p)
    if (duplicados.length) return { duplicados }
  }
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

// Mensaje de WhatsApp con el enlace para que el paciente confirme o cancele
export async function prepararWhatsApp(cita: string): Promise<{ url?: string; error?: string }> {
  const { medico } = await exigirConsultorio()
  const supabase = await crearClienteServidor()
  const { data: c } = await supabase.from('cita').select('inicio, paciente:paciente_id (nombre, telefono)').eq('id', cita).maybeSingle()
  if (!c) return { error: 'Cita no encontrada.' }
  const { data: token, error } = await supabase.rpc('generar_confirmacion', { p_cita: cita })
  if (error) return { error: traducirError(error.message) }
  const h = await headers()
  const host = h.get('x-forwarded-host') ?? h.get('host')
  const proto = h.get('x-forwarded-proto') ?? (host?.startsWith('localhost') || host?.startsWith('127.') ? 'http' : 'https')
  const p = c.paciente as unknown as { nombre: string; telefono: string | null }
  const texto =
    `Hola ${p.nombre}, le recordamos su cita con Dr(a). ${medico.nombre} ${medico.apellidos} el ${fechaLarga(fechaLocalDe(c.inicio))} a las ${horaLocal(c.inicio)} h, ` +
    `en ${medico.consultorio}, ${medico.direccion}. Por favor confirme o avísenos si no podrá asistir aquí: ${proto}://${host}/c/${token}`
  const tel = (p.telefono ?? '').replace(/\D/g, '')
  const numero = tel.length === 10 ? `52${tel}` : tel.length > 10 ? tel : ''
  revalidatePath('/agenda')
  return { url: `https://wa.me/${numero}?text=${encodeURIComponent(texto)}` }
}
