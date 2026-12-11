'use server'

import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { crearClienteServidor } from '@/lib/supabase/server'

export async function salir() {
  const supabase = await crearClienteServidor()
  await supabase.auth.signOut()
  ;(await cookies()).delete('medico')
  redirect('/login')
}

// La asistente que trabaja con varios médicos elige cuál agenda ve
export async function elegirMedico(d: FormData) {
  ;(await cookies()).set('medico', String(d.get('medico') ?? ''), { httpOnly: true, sameSite: 'lax', path: '/', maxAge: 60 * 60 * 24 * 180 })
  redirect('/agenda')
}
