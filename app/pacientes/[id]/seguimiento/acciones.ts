'use server'

import { revalidatePath } from 'next/cache'
import { crearClienteServidor } from '@/lib/supabase/server'
import { exigirMedico } from '@/lib/contexto'
import { traducirError } from '@/lib/errores'
import { REGLA } from '@/lib/clinica'
import type { Resultado } from '@/components/FormAccion'

export async function guardarPerfil(paciente: string, d: FormData) {
  const { medico } = await exigirMedico()
  const supabase = await crearClienteServidor()
  await supabase
    .from('perfil_clinico')
    .upsert({ paciente_id: paciente, medico_id: medico.id, tabaquismo: d.get('tabaquismo') === 'on', tratamiento_ha: d.get('tratamiento_ha') === 'on' }, { onConflict: 'paciente_id' })
  revalidatePath(`/pacientes/${paciente}/seguimiento`)
}

export async function registrarPrevencion(paciente: string, _p: Resultado, d: FormData): Promise<Resultado> {
  const { medico } = await exigirMedico()
  const clave = String(d.get('clave'))
  const fecha = String(d.get('fecha') ?? '')
  if (!REGLA[clave]) return { error: 'Elige qué se aplicó o realizó.' }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return { error: 'Indica la fecha.' }
  const supabase = await crearClienteServidor()
  const { error } = await supabase.from('prevencion').insert({ medico_id: medico.id, paciente_id: paciente, clave, fecha, nota: String(d.get('nota') ?? '').trim() || null })
  if (error) return { error: traducirError(error.message) }
  revalidatePath(`/pacientes/${paciente}/seguimiento`)
  return { ok: `${REGLA[clave].nombre}: registrado.` }
}

export async function borrarPrevencion(paciente: string, d: FormData) {
  await exigirMedico()
  const supabase = await crearClienteServidor()
  await supabase.from('prevencion').delete().eq('id', String(d.get('id')))
  revalidatePath(`/pacientes/${paciente}/seguimiento`)
}
