import { redirect } from 'next/navigation'
import { cookies } from 'next/headers'
import { crearClienteServidor } from '@/lib/supabase/server'
import type { Medico } from '@/lib/consultorio'

export type Contexto = {
  usuario: string
  correo: string
  es_medico: boolean
  medicos: { id: string; nombre: string; consultorio: string }[]
  medico: Medico | null // el consultorio que se está trabajando
  acceso: boolean // prueba vigente o suscripción al corriente: se puede capturar
  suscripcion: Suscripcion | null // solo la ve el médico
}
export type Suscripcion = { estado: string; plan: 'mensual' | 'anual' | null; periodo_fin: string | null; cancelar_al_final: boolean }

// Quién entra y de qué consultorio trabaja: el suyo (médico) o el del médico al que asiste
export async function obtenerContexto(): Promise<Contexto> {
  const medicoElegido = (await cookies()).get('medico')?.value
  const supabase = await crearClienteServidor()
  const { data: u } = await supabase.auth.getUser()
  if (!u.user) redirect('/login')
  const { data } = await supabase.rpc('mi_contexto')
  const c = (data ?? { correo: '', es_medico: false, medicos: [] }) as Omit<Contexto, 'usuario' | 'medico'>
  const id = c.es_medico ? u.user.id : (c.medicos.find((m) => m.id === medicoElegido) ?? c.medicos[0])?.id
  if (!id) return { ...c, usuario: u.user.id, medico: null, acceso: true, suscripcion: null }
  const [{ data: m }, { data: acceso }, { data: s }] = await Promise.all([
    supabase.from('medico').select('*').eq('id', id).maybeSingle(),
    supabase.rpc('acceso_vigente', { p_medico: id }),
    c.es_medico ? supabase.from('suscripcion').select('estado, plan, periodo_fin, cancelar_al_final').eq('medico_id', id).maybeSingle() : Promise.resolve({ data: null }),
  ])
  return { ...c, usuario: u.user.id, medico: (m as Medico) ?? null, acceso: acceso !== false, suscripcion: (s as Suscripcion) ?? null }
}

// Para páginas que necesitan un consultorio: si no hay, a dar de alta el perfil
export async function exigirConsultorio() {
  const ctx = await obtenerContexto()
  if (!ctx.medico) redirect('/bienvenida')
  return ctx as Contexto & { medico: Medico }
}

// Solo el médico titular (notas, recetas, órdenes, perfil)
export async function exigirMedico() {
  const ctx = await exigirConsultorio()
  if (!ctx.es_medico) redirect('/agenda')
  return ctx
}
