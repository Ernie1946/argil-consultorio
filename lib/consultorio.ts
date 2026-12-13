// Reglas y textos del consultorio
export const ESTADO_CITA: Record<string, { texto: string; color: string }> = {
  agendada: { texto: 'Agendada', color: 'bg-slate-100 text-slate-700' },
  confirmada: { texto: 'Confirmada', color: 'bg-sky-100 text-sky-900' },
  en_espera: { texto: 'En sala de espera', color: 'bg-amber-100 text-amber-900' },
  en_consulta: { texto: 'En consulta', color: 'bg-violet-100 text-violet-900' },
  atendida: { texto: 'Atendida', color: 'bg-emerald-100 text-emerald-900' },
  cancelada: { texto: 'Cancelada', color: 'bg-slate-200 text-slate-500 line-through' },
  no_asistio: { texto: 'No asistió', color: 'bg-red-100 text-red-800' },
}
export const CITA_ABIERTA = ['agendada', 'confirmada', 'en_espera', 'en_consulta']

export const DIAS = ['', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo']

// Campos de cada nota: historia clínica la primera vez y nota de consulta después (NOM-004)
export const CAMPOS_NOTA: Record<'historia' | 'consulta', { clave: string; titulo: string; filas: number; soloMujer?: boolean }[]> = {
  historia: [
    { clave: 'padecimiento', titulo: 'Motivo de consulta y padecimiento actual', filas: 4 },
    { clave: 'heredofamiliares', titulo: 'Antecedentes heredofamiliares', filas: 2 },
    { clave: 'patologicos', titulo: 'Antecedentes personales patológicos (enfermedades, cirugías, hospitalizaciones, medicamentos)', filas: 3 },
    { clave: 'no_patologicos', titulo: 'Antecedentes personales no patológicos (hábitos, tabaquismo, alcohol, actividad física)', filas: 2 },
    { clave: 'gineco', titulo: 'Antecedentes gineco-obstétricos', filas: 2, soloMujer: true },
    { clave: 'aparatos', titulo: 'Interrogatorio por aparatos y sistemas', filas: 3 },
    { clave: 'exploracion', titulo: 'Exploración física', filas: 4 },
    { clave: 'estudios', titulo: 'Resultados de estudios previos', filas: 2 },
    { clave: 'plan', titulo: 'Plan y tratamiento', filas: 3 },
    { clave: 'pronostico', titulo: 'Pronóstico', filas: 1 },
  ],
  consulta: [
    { clave: 'subjetivo', titulo: 'Motivo de consulta y evolución', filas: 4 },
    { clave: 'exploracion', titulo: 'Exploración física', filas: 3 },
    { clave: 'estudios', titulo: 'Resultados de estudios', filas: 2 },
    { clave: 'plan', titulo: 'Plan y tratamiento', filas: 3 },
    { clave: 'pronostico', titulo: 'Pronóstico', filas: 1 },
  ],
}

export const SIGNOS: [string, string][] = [
  ['peso_kg', 'Peso (kg)'],
  ['talla_cm', 'Talla (cm)'],
  ['ta', 'TA (mmHg)'],
  ['fc', 'FC (lpm)'],
  ['fr', 'FR (rpm)'],
  ['temp', 'Temp. (°C)'],
  ['spo2', 'SpO₂ (%)'],
  ['glucosa', 'Glucosa (mg/dL)'],
]

export const imc = (s: Record<string, string> | null | undefined) => {
  const p = Number(s?.peso_kg)
  const t = Number(s?.talla_cm) / 100
  return p > 0 && t > 0 ? Math.round((p / (t * t)) * 10) / 10 : null
}

export const resumenSignos = (s: Record<string, string> | null | undefined) => {
  if (!s) return ''
  const partes = SIGNOS.filter(([k]) => s[k]).map(([k, t]) => `${t.replace(/ \(.*\)/, '')} ${s[k]}`)
  const i = imc(s)
  if (i) partes.push(`IMC ${i}`)
  return partes.join(' · ')
}

// Estudios más pedidos en consulta general (se puede escribir cualquier otro)
export const ESTUDIOS_COMUNES: { tipo: 'laboratorio' | 'imagen' | 'gabinete'; nombre: string }[] = [
  { tipo: 'laboratorio', nombre: 'Biometría hemática completa' },
  { tipo: 'laboratorio', nombre: 'Química sanguínea (glucosa, urea, creatinina, ácido úrico)' },
  { tipo: 'laboratorio', nombre: 'Perfil de lípidos' },
  { tipo: 'laboratorio', nombre: 'Hemoglobina glucosilada (HbA1c)' },
  { tipo: 'laboratorio', nombre: 'Examen general de orina' },
  { tipo: 'laboratorio', nombre: 'Pruebas de función hepática' },
  { tipo: 'laboratorio', nombre: 'Electrolitos séricos' },
  { tipo: 'laboratorio', nombre: 'Perfil tiroideo (TSH, T4 libre)' },
  { tipo: 'laboratorio', nombre: 'Microalbuminuria' },
  { tipo: 'laboratorio', nombre: 'Antígeno prostático específico' },
  { tipo: 'laboratorio', nombre: 'Tiempos de coagulación (TP, TTP, INR)' },
  { tipo: 'laboratorio', nombre: 'Coproparasitoscópico seriado' },
  { tipo: 'imagen', nombre: 'Radiografía de tórax PA' },
  { tipo: 'imagen', nombre: 'Ultrasonido de abdomen superior' },
  { tipo: 'imagen', nombre: 'Ultrasonido pélvico' },
  { tipo: 'imagen', nombre: 'Mastografía bilateral' },
  { tipo: 'gabinete', nombre: 'Electrocardiograma de 12 derivaciones' },
]

export type Nota = {
  id: string
  tipo: 'historia' | 'consulta'
  contenido: Record<string, string>
  signos: Record<string, string> | null
  diagnosticos: { clave: string; nombre: string }[]
  estado: 'borrador' | 'firmada'
  firmada_en: string | null
  hash_sha256: string | null
  creado_en: string
  cita_id: string | null
  paciente_id: string
}
export type ItemReceta = { medicamento: string; indicacion: string; cantidad?: string | null }
export type Receta = { id: string; folio: string; cita_id: string | null; items: ItemReceta[]; indicaciones: string | null; diagnostico: string | null; creada_en: string; anulada_en: string | null; peso_kg: number | null; talla_cm: number | null; paciente_id: string }
export type Orden = { id: string; folio: string; cita_id: string | null; estudios: { nombre: string; tipo: string }[]; diagnostico: string | null; indicaciones: string | null; creada_en: string; anulada_en: string | null; paciente_id: string }
export type Paciente = {
  id: string
  medico_id: string
  expediente: string
  nombre: string
  apellidos: string
  sexo: 'H' | 'M' | null
  fecha_nacimiento: string | null
  curp: string | null
  telefono: string | null
  correo: string | null
  direccion: string | null
  alergias: string | null
  tipo_sangre: string | null
  notas_admin: string | null
  activo: boolean
  fusionado_con?: string | null
  creado_en?: string
}

// Paciente registrado con cita rápida: faltan datos para firmar nota y receta
export const faltanDatos = (p: Pick<Paciente, 'apellidos' | 'sexo'>) => [!p.apellidos?.trim() && 'apellidos', !p.sexo && 'sexo'].filter(Boolean) as string[]
export const nombreCompleto = (p: Pick<Paciente, 'nombre' | 'apellidos'>) => `${p.nombre} ${p.apellidos ?? ''}`.trim()
export const textoSexo = (s: Paciente['sexo']) => (s === 'M' ? 'Mujer' : s === 'H' ? 'Hombre' : 'Sexo sin registrar')
export type Cita = {
  id: string
  medico_id: string
  paciente_id: string
  inicio: string
  fin: string
  tipo: 'primera' | 'subsecuente'
  motivo: string | null
  estado: string
  signos: Record<string, string> | null
  motivo_cancelacion: string | null
  respuesta_paciente?: 'confirma' | 'cancela' | null
  respondio_en?: string | null
}
export type Medico = {
  id: string
  nombre: string
  apellidos: string
  especialidad: string
  cedula: string
  cedula_especialidad: string | null
  universidad: string | null
  consultorio: string
  direccion: string
  telefono: string | null
  correo: string | null
  duracion_min: number
  horario: Record<string, string>
  logo_path: string | null
  prueba_hasta: string
}

// Horario "09:00-14:00,16:00-19:00" → huecos de la agenda para ese día
export function huecosDelDia(horario: string | undefined, duracion: number): string[] {
  if (!horario) return []
  const r: string[] = []
  for (const tramo of horario.split(',')) {
    const [a, b] = tramo.trim().split('-')
    if (!a || !b) continue
    const min = (h: string) => Number(h.slice(0, 2)) * 60 + Number(h.slice(3, 5))
    for (let t = min(a); t + duracion <= min(b); t += duracion) r.push(`${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`)
  }
  return r
}
export const horarioValido = (h: string) => h === '' || /^\d{2}:\d{2}-\d{2}:\d{2}(,\s*\d{2}:\d{2}-\d{2}:\d{2})*$/.test(h.trim())
