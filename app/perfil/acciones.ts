'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { crearClienteServidor } from '@/lib/supabase/server'
import { traducirError } from '@/lib/errores'
import { horarioValido } from '@/lib/consultorio'
import type { Resultado } from '@/components/FormAccion'

const t = (d: FormData, k: string) => String(d.get(k) ?? '').trim()
const o = (d: FormData, k: string) => t(d, k) || null

async function usuario() {
  const supabase = await crearClienteServidor()
  const { data } = await supabase.auth.getUser()
  if (!data.user) redirect('/login')
  return { supabase, user: data.user }
}

// Alta (primera vez) o cambio de los datos del médico y del consultorio
export async function guardarMedico(_p: Resultado, d: FormData): Promise<Resultado> {
  const { supabase, user } = await usuario()
  const datos = {
    nombre: t(d, 'nombre'),
    apellidos: t(d, 'apellidos'),
    especialidad: t(d, 'especialidad') || 'Medicina general',
    cedula: t(d, 'cedula'),
    cedula_especialidad: o(d, 'cedula_especialidad'),
    universidad: o(d, 'universidad'),
    consultorio: t(d, 'consultorio'),
    direccion: t(d, 'direccion'),
    telefono: o(d, 'telefono'),
    correo: o(d, 'correo_publico'),
  }
  if (!datos.nombre || !datos.apellidos) return { error: 'Escribe tu nombre y apellidos.' }
  if (!/^\d{7,8}$/.test(datos.cedula)) return { error: 'La cédula profesional son 7 u 8 dígitos.' }
  if (datos.cedula_especialidad && !/^\d{7,8}$/.test(datos.cedula_especialidad)) return { error: 'La cédula de especialidad son 7 u 8 dígitos.' }
  if (!datos.consultorio || !datos.direccion) return { error: 'Escribe el nombre y la dirección del consultorio (salen en la receta).' }
  const { data: ya } = await supabase.from('medico').select('id').eq('id', user.id).maybeSingle()
  const { error } = ya ? await supabase.from('medico').update({ ...datos, actualizado_en: new Date().toISOString() }).eq('id', user.id) : await supabase.from('medico').insert({ id: user.id, ...datos })
  if (error) return { error: traducirError(error.message) }
  revalidatePath('/', 'layout')
  if (!ya) redirect('/perfil?nuevo=1')
  return { ok: 'Datos guardados.' }
}

export async function guardarHorario(_p: Resultado, d: FormData): Promise<Resultado> {
  const { supabase, user } = await usuario()
  const duracion = Number(t(d, 'duracion_min'))
  if (!(duracion >= 10 && duracion <= 180)) return { error: 'La duración de cada cita debe ser de 10 a 180 minutos.' }
  const horario: Record<string, string> = {}
  for (let i = 1; i <= 7; i++) {
    const h = t(d, `dia${i}`).replace(/\s+/g, '')
    if (!horarioValido(h)) return { error: `Revisa el horario del día ${i}: usa el formato 09:00-14:00,16:00-19:00` }
    if (h) horario[String(i)] = h
  }
  const { error } = await supabase.from('medico').update({ duracion_min: duracion, horario, actualizado_en: new Date().toISOString() }).eq('id', user.id)
  if (error) return { error: traducirError(error.message) }
  revalidatePath('/', 'layout')
  return { ok: 'Horario guardado.' }
}

export async function subirLogo(_p: Resultado, d: FormData): Promise<Resultado> {
  const { supabase, user } = await usuario()
  const f = d.get('logo')
  if (!(f instanceof File) || f.size === 0) return { error: 'Elige una imagen.' }
  if (!['image/png', 'image/jpeg', 'image/webp'].includes(f.type)) return { error: 'El logo debe ser PNG, JPG o WEBP.' }
  if (f.size > 1024 * 1024) return { error: 'El logo debe pesar menos de 1 MB.' }
  const ruta = `${user.id}/logo-${Date.now()}.${f.type.split('/')[1]}`
  const { error } = await supabase.storage.from('logos').upload(ruta, f, { contentType: f.type })
  if (error) return { error: `No se pudo subir el logo: ${error.message}` }
  const { data: m } = await supabase.from('medico').select('logo_path').eq('id', user.id).single()
  await supabase.from('medico').update({ logo_path: ruta }).eq('id', user.id)
  if (m?.logo_path) await supabase.storage.from('logos').remove([m.logo_path])
  revalidatePath('/', 'layout')
  return { ok: 'Logo guardado. Saldrá en recetas y órdenes.' }
}

export async function quitarLogo() {
  const { supabase, user } = await usuario()
  const { data: m } = await supabase.from('medico').select('logo_path').eq('id', user.id).single()
  if (m?.logo_path) {
    await supabase.from('medico').update({ logo_path: null }).eq('id', user.id)
    await supabase.storage.from('logos').remove([m.logo_path])
  }
  revalidatePath('/', 'layout')
}

export async function agregarEquipo(_p: Resultado, d: FormData): Promise<Resultado> {
  const { supabase, user } = await usuario()
  const correo = t(d, 'correo').toLowerCase()
  const nombre = t(d, 'nombre')
  if (!nombre) return { error: 'Escribe el nombre de la asistente.' }
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(correo)) return { error: 'Escribe un correo válido.' }
  if (correo === user.email?.toLowerCase()) return { error: 'Ese es tu propio correo.' }
  const { error } = await supabase.from('equipo').insert({ medico_id: user.id, correo, nombre })
  if (error) return { error: traducirError(error.message) }
  revalidatePath('/perfil')
  return { ok: `Listo. Pide a ${nombre} que cree su cuenta en ARGIL Consultorio con ${correo}; al entrar verá tu agenda.` }
}

export async function cambiarEquipo(d: FormData) {
  const { supabase } = await usuario()
  await supabase.from('equipo').update({ activo: d.get('activo') === '1' }).eq('id', String(d.get('id')))
  revalidatePath('/perfil')
}
