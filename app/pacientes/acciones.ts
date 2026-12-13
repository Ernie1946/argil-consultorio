'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { crearClienteServidor } from '@/lib/supabase/server'
import { exigirConsultorio } from '@/lib/contexto'
import { traducirError } from '@/lib/errores'
import { datosPaciente, validarPaciente, buscarDuplicados, type EstadoPaciente } from '@/lib/pacientes'
import type { Resultado } from '@/components/FormAccion'

export async function crearPaciente(_p: EstadoPaciente, d: FormData): Promise<EstadoPaciente> {
  const { medico } = await exigirConsultorio()
  const p = datosPaciente(d)
  const malo = validarPaciente(p, 'completo')
  if (malo) return { error: malo }
  const supabase = await crearClienteServidor()
  if (d.get('forzar') !== '1') {
    const duplicados = await buscarDuplicados(supabase, medico.id, p)
    if (duplicados.length) return { duplicados }
  }
  const { data, error } = await supabase.from('paciente').insert({ medico_id: medico.id, ...p }).select('id').single()
  if (error) return { error: traducirError(error.message) }
  redirect(`/pacientes/${data.id}`)
}

export async function actualizarPaciente(_p: Resultado, d: FormData): Promise<Resultado> {
  await exigirConsultorio()
  const p = datosPaciente(d)
  const malo = validarPaciente(p, 'edicion')
  if (malo) return { error: malo }
  const id = String(d.get('id'))
  const supabase = await crearClienteServidor()
  const { error } = await supabase.from('paciente').update(p).eq('id', id)
  if (error) return { error: traducirError(error.message) }
  revalidatePath(`/pacientes/${id}`)
  return { ok: 'Datos del paciente guardados.' }
}

// Fusiona dos expedientes del mismo paciente (solo el médico)
export async function fusionar(d: FormData) {
  const supabase = await crearClienteServidor()
  const a = String(d.get('a'))
  const b = String(d.get('b'))
  const conservar = String(d.get('conservar')) === b ? b : a
  const eliminar = conservar === a ? b : a
  const { error } = await supabase.rpc('fusionar_pacientes', { p_conservar: conservar, p_eliminar: eliminar })
  if (error) redirect(`/pacientes/duplicados?error=${encodeURIComponent(traducirError(error.message))}`)
  revalidatePath('/pacientes')
  redirect(`/pacientes/${conservar}?fusionado=1`)
}
