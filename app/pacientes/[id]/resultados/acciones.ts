'use server'

import { revalidatePath } from 'next/cache'
import { headers } from 'next/headers'
import { crearClienteServidor } from '@/lib/supabase/server'
import { exigirMedico } from '@/lib/contexto'
import { traducirError } from '@/lib/errores'
import { ANALITOS, ldlFriedewald, tfgCkdEpi } from '@/lib/clinica'
import { edad, fecha } from '@/lib/formato'

export type EstadoResultado = { error?: string; ok?: string } | null
export type EstadoEnlace = { error?: string; url?: string; whatsapp?: string | null; vence?: string } | null

// Alta o corrección de un resultado. El archivo ya lo subió el navegador a
// la carpeta privada del médico; aquí llega solo su ruta.
export async function guardarResultado(paciente: string, _p: EstadoResultado, d: FormData): Promise<EstadoResultado> {
  const { medico } = await exigirMedico()
  const supabase = await crearClienteServidor()
  const { data: p } = await supabase.from('paciente').select('sexo, fecha_nacimiento').eq('id', paciente).eq('medico_id', medico.id).maybeSingle()
  if (!p) return { error: 'Paciente no encontrado.' }
  const t = (k: string) => String(d.get(k) ?? '').trim()
  const id = t('id')
  const fechaR = t('fecha')
  const estudio = t('estudio')
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fechaR)) return { error: 'Indica la fecha del resultado.' }
  if (estudio.length < 2) return { error: 'Escribe qué estudio es.' }
  const valores: Record<string, number> = {}
  for (const a of ANALITOS) {
    const v = t(`v_${a.clave}`).replace(',', '.')
    if (!v) continue
    const n = Number(v)
    if (!Number.isFinite(n) || n < a.min || n > a.max) return { error: `Revisa ${a.nombre}: debe estar entre ${a.min} y ${a.max} ${a.unidad}.` }
    valores[a.clave] = n
  }
  if (!valores.ldl) {
    const ldl = ldlFriedewald(valores)
    if (ldl && ldl > 0) valores.ldl = ldl
  }
  const años = edad(p.fecha_nacimiento)
  if (valores.creatinina && !valores.tfg && años !== null && años >= 18) {
    const tfg = tfgCkdEpi(valores.creatinina, años, p.sexo)
    if (tfg) valores.tfg = tfg
  }
  const archivoPath = t('archivo_path')
  if (archivoPath && !archivoPath.startsWith(`${medico.id}/${paciente}/`)) return { error: 'Archivo no válido.' }
  const fila: Record<string, unknown> = {
    fecha: fechaR,
    estudio,
    valores,
    interpretacion: t('interpretacion') || null,
    orden_id: t('orden_id') || null,
  }
  if (archivoPath) Object.assign(fila, { archivo_path: archivoPath, archivo_nombre: t('archivo_nombre').slice(0, 200) || 'archivo', archivo_tipo: t('archivo_tipo') || null })
  if (!id && !archivoPath && Object.keys(valores).length === 0 && !fila.interpretacion) return { error: 'Sube el archivo o captura al menos un valor.' }

  if (id) {
    const { data: antes } = await supabase.from('resultado').select('archivo_path').eq('id', id).maybeSingle()
    const { error } = await supabase.from('resultado').update(fila).eq('id', id)
    if (error) return { error: traducirError(error.message) }
    if (archivoPath && antes?.archivo_path && antes.archivo_path !== archivoPath) await supabase.storage.from('resultados').remove([antes.archivo_path])
  } else {
    const { error } = await supabase.from('resultado').insert({ ...fila, medico_id: medico.id, paciente_id: paciente })
    if (error) {
      if (archivoPath) await supabase.storage.from('resultados').remove([archivoPath])
      return { error: traducirError(error.message) }
    }
  }
  revalidatePath(`/pacientes/${paciente}/resultados`)
  revalidatePath(`/pacientes/${paciente}/seguimiento`)
  return { ok: id ? 'Resultado corregido.' : 'Resultado guardado.' }
}

// Enlace personal para el paciente (los archivos van con URL firmada de la misma vigencia)
export async function crearEnlace(paciente: string, _p: EstadoEnlace, d: FormData): Promise<EstadoEnlace> {
  const { medico } = await exigirMedico()
  const supabase = await crearClienteServidor()
  const ids = d.getAll('resultado').map(String)
  const dias = Number(d.get('dias')) || 7
  if (ids.length === 0) return { error: 'Marca los resultados que quieres compartir.' }
  const { data: rs } = await supabase.from('resultado').select('id, archivo_path').in('id', ids).eq('paciente_id', paciente)
  const conArchivo = (rs ?? []).filter((r) => r.archivo_path)
  const archivos: Record<string, string> = {}
  if (conArchivo.length) {
    const { data: firmas, error } = await supabase.storage.from('resultados').createSignedUrls(
      conArchivo.map((r) => r.archivo_path!),
      dias * 86400,
    )
    if (error || !firmas) return { error: 'No se pudieron preparar los archivos. Intenta de nuevo.' }
    for (const r of conArchivo) {
      const f = firmas.find((x) => x.path === r.archivo_path)
      if (f?.signedUrl) archivos[r.id] = f.signedUrl
    }
  }
  const { data, error } = await supabase.rpc('crear_enlace', { p_paciente: paciente, p_resultados: ids, p_dias: dias, p_archivos: archivos })
  if (error) return { error: traducirError(error.message) }
  const h = await headers()
  const host = h.get('x-forwarded-host') ?? h.get('host')
  const proto = h.get('x-forwarded-proto') ?? (host?.startsWith('localhost') || host?.startsWith('127.') ? 'http' : 'https')
  const url = `${proto}://${host}/r/${data.token}`
  const vence = fecha(data.expira_en)
  const { data: p } = await supabase.from('paciente').select('nombre, telefono').eq('id', paciente).single()
  const tel = (p?.telefono ?? '').replace(/\D/g, '')
  const numero = tel.length === 10 ? `52${tel}` : tel.length >= 11 ? tel : null
  const texto = `Hola ${p?.nombre ?? ''}, le comparto sus resultados de parte de Dr(a). ${medico.nombre} ${medico.apellidos}. Es un enlace personal, válido hasta el ${vence}: ${url}`
  revalidatePath(`/pacientes/${paciente}/resultados`)
  return { url, vence, whatsapp: numero ? `https://wa.me/${numero}?text=${encodeURIComponent(texto)}` : `https://wa.me/?text=${encodeURIComponent(texto)}` }
}

export async function revocarEnlace(paciente: string, d: FormData) {
  await exigirMedico()
  const supabase = await crearClienteServidor()
  await supabase.rpc('revocar_enlace', { p_id: String(d.get('id')) })
  revalidatePath(`/pacientes/${paciente}/resultados`)
}
