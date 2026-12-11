'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { crearClienteServidor } from '@/lib/supabase/server'
import { exigirConsultorio } from '@/lib/contexto'
import { traducirError } from '@/lib/errores'
import { datosPaciente, validarPaciente } from '@/app/agenda/acciones'
import type { Resultado } from '@/components/FormAccion'

export async function crearPaciente(_p: Resultado, d: FormData): Promise<Resultado> {
  const { medico } = await exigirConsultorio()
  const p = await datosPaciente(d)
  const malo = await validarPaciente(p)
  if (malo) return { error: malo }
  const supabase = await crearClienteServidor()
  const { data, error } = await supabase.from('paciente').insert({ medico_id: medico.id, ...p }).select('id').single()
  if (error) return { error: traducirError(error.message) }
  redirect(`/pacientes/${data.id}`)
}

export async function actualizarPaciente(_p: Resultado, d: FormData): Promise<Resultado> {
  await exigirConsultorio()
  const p = await datosPaciente(d)
  const malo = await validarPaciente(p)
  if (malo) return { error: malo }
  const id = String(d.get('id'))
  const supabase = await crearClienteServidor()
  const { error } = await supabase.from('paciente').update(p).eq('id', id)
  if (error) return { error: traducirError(error.message) }
  revalidatePath(`/pacientes/${id}`)
  return { ok: 'Datos del paciente guardados.' }
}
