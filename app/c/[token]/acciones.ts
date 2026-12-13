'use server'

import { revalidatePath } from 'next/cache'
import { crearClienteServidor } from '@/lib/supabase/server'

// El paciente (sin cuenta) confirma o cancela su cita
export async function responder(token: string, d: FormData) {
  const respuesta = d.get('respuesta') === 'cancela' ? 'cancela' : 'confirma'
  const supabase = await crearClienteServidor()
  await supabase.rpc('responder_cita', { p_token: token, p_respuesta: respuesta })
  revalidatePath(`/c/${token}`)
}
