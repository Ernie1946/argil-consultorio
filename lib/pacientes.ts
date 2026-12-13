import type { SupabaseClient } from '@supabase/supabase-js'

const t = (d: FormData, k: string) => String(d.get(k) ?? '').trim()

export type DatosPaciente = ReturnType<typeof datosPaciente>
export type Duplicado = { id: string; expediente: string; nombre: string; apellidos: string; telefono: string | null; fecha_nacimiento: string | null; motivo: string }
export type EstadoPaciente = { error?: string; ok?: string; duplicados?: Duplicado[] } | null

export function datosPaciente(d: FormData) {
  const sexo = t(d, 'sexo')
  return {
    nombre: t(d, 'nombre'),
    apellidos: t(d, 'apellidos'),
    sexo: sexo === 'H' || sexo === 'M' ? sexo : null,
    fecha_nacimiento: t(d, 'fecha_nacimiento') || null,
    curp: t(d, 'curp').toUpperCase() || null,
    telefono: t(d, 'telefono') || null,
    correo: t(d, 'correo').toLowerCase() || null,
    direccion: t(d, 'direccion') || null,
    alergias: t(d, 'alergias') || null,
    tipo_sangre: t(d, 'tipo_sangre') || null,
    notas_admin: t(d, 'notas_admin') || null,
  }
}

// rapido: cita por teléfono (nombre y WhatsApp); completo: alta normal; edicion: corrección de datos
export function validarPaciente(p: DatosPaciente, modo: 'rapido' | 'completo' | 'edicion') {
  if (!p.nombre) return 'Escribe el nombre del paciente.'
  if (modo === 'rapido' && (p.telefono ?? '').replace(/\D/g, '').length < 10) return 'Escribe el teléfono (10 dígitos) para poder confirmarle la cita.'
  if (modo === 'completo' && !p.apellidos) return 'Escribe los apellidos del paciente.'
  if (modo === 'completo' && !p.sexo) return 'Indica el sexo del paciente.'
  if (p.curp && p.curp.length !== 18) return 'La CURP tiene 18 caracteres.'
  return null
}

// ¿Ya está registrado? (misma CURP, mismo teléfono o nombre parecido)
export async function buscarDuplicados(supabase: SupabaseClient, medico: string, p: DatosPaciente, excluir?: string) {
  const { data } = await supabase.rpc('posibles_duplicados', {
    p_medico: medico,
    p_nombre: p.nombre,
    p_apellidos: p.apellidos,
    p_telefono: p.telefono,
    p_curp: p.curp,
    p_excluir: excluir ?? null,
  })
  return (data ?? []) as Duplicado[]
}
