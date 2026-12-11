'use server'

import { revalidatePath } from 'next/cache'
import { crearClienteServidor } from '@/lib/supabase/server'
import { traducirError } from '@/lib/errores'
import { CAMPOS_NOTA, ESTUDIOS_COMUNES } from '@/lib/consultorio'
import type { Resultado } from '@/components/FormAccion'

export type Cie10 = { codigo: string; descripcion: string; sexo: string | null }
export type Medicamento = { clave: string; generico: string; forma: string | null; concentracion: string | null; presentacion: string | null; via: string | null; grupo_controlado: string | null; alto_riesgo: boolean }

const t = (d: FormData, k: string) => String(d.get(k) ?? '').trim()

export async function buscarCie10(q: string): Promise<Cie10[]> {
  const supabase = await crearClienteServidor()
  const { data } = await supabase.rpc('buscar_cie10', { p_texto: q.slice(0, 80) })
  return ((data ?? []) as Cie10[]).map(({ codigo, descripcion, sexo }) => ({ codigo, descripcion, sexo }))
}

export async function buscarMedicamento(q: string): Promise<Medicamento[]> {
  const supabase = await crearClienteServidor()
  const { data } = await supabase.rpc('buscar_medicamento', { p_texto: q.slice(0, 80) })
  return ((data ?? []) as Medicamento[]).map(({ clave, generico, forma, concentracion, presentacion, via, grupo_controlado, alto_riesgo }) => ({
    clave,
    generico,
    forma,
    concentracion,
    presentacion,
    via,
    grupo_controlado,
    alto_riesgo,
  }))
}

// Guarda el borrador y, si se pidió, lo firma (pide contraseña si la sesión tiene más de 10 min)
export type EstadoNota = { error?: string; ok?: string; pedirContrasena?: boolean } | null

export async function guardarNota(cita: string, _p: EstadoNota, d: FormData): Promise<EstadoNota> {
  const supabase = await crearClienteServidor()
  const tipo = t(d, 'tipo') === 'historia' ? 'historia' : 'consulta'
  const contenido: Record<string, string> = {}
  for (const c of CAMPOS_NOTA[tipo]) {
    const v = t(d, c.clave)
    if (v) contenido[c.clave] = v
  }
  let diagnosticos: unknown = []
  try {
    diagnosticos = JSON.parse(t(d, 'diagnosticos') || '[]')
  } catch {}
  const firmar = d.get('accion') === 'firmar'
  const contrasena = String(d.get('contrasena') ?? '')
  if (firmar && contrasena) {
    const { data: u } = await supabase.auth.getUser()
    const { error } = await supabase.auth.signInWithPassword({ email: u.user?.email ?? '', password: contrasena })
    if (error) return { error: 'Contraseña incorrecta. No se firmó (el borrador sigue igual).', pedirContrasena: true }
  }
  const { data: id, error } = await supabase.rpc('guardar_nota', { p_cita: cita, p_tipo: tipo, p_contenido: contenido, p_diagnosticos: diagnosticos })
  if (error) return { error: traducirError(error.message) }
  revalidatePath(`/cita/${cita}`)
  if (!firmar) return { ok: 'Borrador guardado.' }
  const { error: e2 } = await supabase.rpc('firmar_nota', { p_nota: id })
  if (e2) {
    if (e2.message.includes('contraseña')) return { error: 'Por seguridad, escribe tu contraseña para firmar.', pedirContrasena: true }
    return { error: `Se guardó el borrador, pero no se pudo firmar: ${traducirError(e2.message)}` }
  }
  revalidatePath('/agenda')
  return { ok: 'Nota firmada.' }
}

export async function crearReceta(cita: string, _p: Resultado, d: FormData): Promise<Resultado> {
  const supabase = await crearClienteServidor()
  const meds = d.getAll('medicamento').map(String)
  const ind = d.getAll('indicacion').map(String)
  const cant = d.getAll('cantidad').map(String)
  const items = meds
    .map((m, i) => ({ medicamento: m.trim(), indicacion: (ind[i] ?? '').trim(), cantidad: (cant[i] ?? '').trim() || null }))
    .filter((x) => x.medicamento || x.indicacion)
  if (items.length === 0) return { error: 'Agrega al menos un medicamento.' }
  const { data, error } = await supabase.rpc('crear_receta', { p_cita: cita, p_items: items, p_indicaciones: t(d, 'indicaciones'), p_diagnostico: t(d, 'diagnostico') })
  if (error) return { error: traducirError(error.message) }
  revalidatePath(`/cita/${cita}`)
  return { ok: 'Receta lista.', enlace: { href: `/imprimir/receta/${data}`, texto: 'Imprimir receta' } }
}

export async function crearOrden(cita: string, _p: Resultado, d: FormData): Promise<Resultado> {
  const supabase = await crearClienteServidor()
  const estudios = d
    .getAll('estudio')
    .map(String)
    .map((n) => ({ nombre: n, tipo: ESTUDIOS_COMUNES.find((e) => e.nombre === n)?.tipo ?? 'laboratorio' }))
  for (const linea of t(d, 'otros').split('\n')) {
    const n = linea.trim()
    if (n) estudios.push({ nombre: n, tipo: /radiograf|ultrason|tomograf|resonancia|mastograf|rx\b|usg|tac\b/i.test(n) ? 'imagen' : /electro|espirom|holter|prueba de esfuerzo|ecocardio/i.test(n) ? 'gabinete' : 'laboratorio' })
  }
  if (estudios.length === 0) return { error: 'Marca o escribe al menos un estudio.' }
  const { data, error } = await supabase.rpc('crear_orden', { p_cita: cita, p_estudios: estudios, p_diagnostico: t(d, 'diagnostico'), p_indicaciones: t(d, 'indicaciones') })
  if (error) return { error: traducirError(error.message) }
  revalidatePath(`/cita/${cita}`)
  return { ok: 'Orden lista.', enlace: { href: `/imprimir/orden/${data}`, texto: 'Imprimir orden' } }
}

export async function anularDocumento(d: FormData) {
  const supabase = await crearClienteServidor()
  await supabase.rpc('anular_documento', { p_tipo: t(d, 'tipo'), p_id: t(d, 'id') })
  revalidatePath('/', 'layout')
}
