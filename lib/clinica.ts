// Cálculos y reglas clínicas del seguimiento (medicina general y familiar).
// Las metas son generales (ADA 2025, GPC y NOM mexicanas): el médico individualiza.

export type Semaforo = 'verde' | 'amarillo' | 'rojo' | 'gris'

export const COLOR: Record<Semaforo, string> = {
  verde: 'bg-emerald-100 text-emerald-900 border-emerald-300',
  amarillo: 'bg-amber-100 text-amber-900 border-amber-300',
  rojo: 'bg-red-100 text-red-800 border-red-300',
  gris: 'bg-slate-100 text-slate-600 border-slate-300',
}
export const PUNTO: Record<Semaforo, string> = { verde: 'bg-emerald-500', amarillo: 'bg-amber-400', rojo: 'bg-red-500', gris: 'bg-slate-300' }

// ---------------------------------------------------------------------
// Valores de laboratorio que se capturan con cada resultado
// ---------------------------------------------------------------------
export const ANALITOS: { clave: string; nombre: string; unidad: string; min: number; max: number; paso: string }[] = [
  { clave: 'hba1c', nombre: 'HbA1c', unidad: '%', min: 3, max: 20, paso: '0.1' },
  { clave: 'glucosa', nombre: 'Glucosa en ayuno', unidad: 'mg/dL', min: 20, max: 1500, paso: '1' },
  { clave: 'colesterol', nombre: 'Colesterol total', unidad: 'mg/dL', min: 50, max: 1000, paso: '1' },
  { clave: 'hdl', nombre: 'Colesterol HDL', unidad: 'mg/dL', min: 5, max: 200, paso: '1' },
  { clave: 'ldl', nombre: 'Colesterol LDL', unidad: 'mg/dL', min: 5, max: 600, paso: '1' },
  { clave: 'trigliceridos', nombre: 'Triglicéridos', unidad: 'mg/dL', min: 10, max: 10000, paso: '1' },
  { clave: 'creatinina', nombre: 'Creatinina', unidad: 'mg/dL', min: 0.1, max: 30, paso: '0.01' },
  { clave: 'tfg', nombre: 'TFG (CKD-EPI)', unidad: 'mL/min/1.73 m²', min: 1, max: 200, paso: '1' },
  { clave: 'acr', nombre: 'Albúmina/creatinina en orina', unidad: 'mg/g', min: 0.1, max: 20000, paso: '0.1' },
  { clave: 'acido_urico', nombre: 'Ácido úrico', unidad: 'mg/dL', min: 0.5, max: 30, paso: '0.1' },
  { clave: 'tsh', nombre: 'TSH', unidad: 'µUI/mL', min: 0.001, max: 500, paso: '0.01' },
  { clave: 'hemoglobina', nombre: 'Hemoglobina', unidad: 'g/dL', min: 2, max: 25, paso: '0.1' },
  { clave: 'alt', nombre: 'ALT (TGP)', unidad: 'U/L', min: 1, max: 10000, paso: '1' },
  { clave: 'ast', nombre: 'AST (TGO)', unidad: 'U/L', min: 1, max: 10000, paso: '1' },
  { clave: 'potasio', nombre: 'Potasio', unidad: 'mEq/L', min: 1, max: 10, paso: '0.1' },
  { clave: 'sodio', nombre: 'Sodio', unidad: 'mEq/L', min: 100, max: 180, paso: '1' },
]
export const ANALITO = Object.fromEntries(ANALITOS.map((a) => [a.clave, a]))
export type Valores = Partial<Record<string, number>>

// LDL por Friedewald cuando no viene medido (válido con triglicéridos < 400)
export function ldlFriedewald(v: Valores) {
  if (v.colesterol && v.hdl && v.trigliceridos && v.trigliceridos < 400) return Math.round(v.colesterol - v.hdl - v.trigliceridos / 5)
  return null
}

// TFG por CKD-EPI 2021 (sin raza)
export function tfgCkdEpi(creatinina: number, edad: number, sexo: 'H' | 'M') {
  if (!(creatinina > 0) || !(edad >= 18)) return null
  const k = sexo === 'M' ? 0.7 : 0.9
  const a = sexo === 'M' ? -0.241 : -0.302
  const r = creatinina / k
  const tfg = 142 * Math.pow(Math.min(r, 1), a) * Math.pow(Math.max(r, 1), -1.2) * Math.pow(0.9938, edad) * (sexo === 'M' ? 1.012 : 1)
  return Math.round(tfg)
}

// ---------------------------------------------------------------------
// Padecimientos crónicos según los diagnósticos CIE-10 firmados
// ---------------------------------------------------------------------
export type Cronicos = { dm: boolean; has: boolean; dislipidemia: boolean; obesidad: boolean; erc: boolean }
export function detectarCronicos(claves: string[]): Cronicos {
  const t = (re: RegExp) => claves.some((c) => re.test(c.toUpperCase()))
  return {
    dm: t(/^E1[0-4]/),
    has: t(/^I1[0-5]/),
    dislipidemia: t(/^E78/),
    obesidad: t(/^E66/),
    erc: t(/^N18/),
  }
}
export const NOMBRE_CRONICO: Record<keyof Cronicos, string> = {
  dm: 'Diabetes',
  has: 'Hipertensión',
  dislipidemia: 'Dislipidemia',
  obesidad: 'Obesidad',
  erc: 'Enfermedad renal crónica',
}

// ---------------------------------------------------------------------
// Metas y semáforo de cada indicador
// ---------------------------------------------------------------------
export type Indicador = 'peso' | 'imc' | 'ta' | 'glucosa' | 'hba1c' | 'ldl' | 'trigliceridos' | 'hdl' | 'tfg' | 'acr'

export function evaluar(ind: Indicador, valor: number, c: Cronicos, sexo: 'H' | 'M', diastolica?: number): { s: Semaforo; meta: string } {
  switch (ind) {
    case 'imc':
      return { s: valor >= 30 || valor < 18.5 ? 'rojo' : valor >= 25 ? 'amarillo' : 'verde', meta: '18.5 a 24.9' }
    case 'ta': {
      const d = diastolica ?? 0
      return { s: valor >= 140 || d >= 90 ? 'rojo' : valor >= 130 || d >= 80 ? 'amarillo' : 'verde', meta: 'menor de 130/80' }
    }
    case 'glucosa':
      return c.dm
        ? { s: valor > 180 || valor < 70 ? 'rojo' : valor > 130 ? 'amarillo' : 'verde', meta: '80 a 130 en ayuno' }
        : { s: valor >= 126 ? 'rojo' : valor >= 100 ? 'amarillo' : 'verde', meta: 'menor de 100 en ayuno' }
    case 'hba1c':
      return c.dm ? { s: valor >= 8 ? 'rojo' : valor >= 7 ? 'amarillo' : 'verde', meta: 'menor de 7%' } : { s: valor >= 6.5 ? 'rojo' : valor >= 5.7 ? 'amarillo' : 'verde', meta: 'menor de 5.7%' }
    case 'ldl':
      return c.dm ? { s: valor >= 100 ? 'rojo' : valor >= 70 ? 'amarillo' : 'verde', meta: 'menor de 70' } : { s: valor >= 130 ? 'rojo' : valor >= 100 ? 'amarillo' : 'verde', meta: 'menor de 100' }
    case 'trigliceridos':
      return { s: valor >= 500 ? 'rojo' : valor >= 150 ? 'amarillo' : 'verde', meta: 'menor de 150' }
    case 'hdl': {
      const m = sexo === 'M' ? 50 : 40
      return { s: valor >= m ? 'verde' : 'amarillo', meta: `${m} o más` }
    }
    case 'tfg':
      return { s: valor < 30 ? 'rojo' : valor < 60 ? 'amarillo' : 'verde', meta: '60 o más' }
    case 'acr':
      return { s: valor > 300 ? 'rojo' : valor >= 30 ? 'amarillo' : 'verde', meta: 'menor de 30' }
    default:
      return { s: 'gris', meta: '' }
  }
}

// ---------------------------------------------------------------------
// Riesgo cardiovascular global a 10 años: Framingham 2008 (D'Agostino)
// ---------------------------------------------------------------------
export type DatosRiesgo = { edad: number | null; sexo: 'H' | 'M'; colesterol?: number; hdl?: number; sistolica?: number; tratamientoHA: boolean; tabaquismo: boolean; diabetes: boolean }

export function framingham(d: DatosRiesgo): { riesgo: number; s: Semaforo; categoria: string } | { falta: string[] } {
  const falta: string[] = []
  if (d.edad === null) falta.push('fecha de nacimiento')
  else if (d.edad < 30 || d.edad > 74) return { falta: ['edad entre 30 y 74 años (la escala no aplica fuera de ese rango)'] }
  if (!d.colesterol) falta.push('colesterol total')
  if (!d.hdl) falta.push('HDL')
  if (!d.sistolica) falta.push('presión sistólica')
  if (falta.length) return { falta }
  const ln = Math.log
  const mujer = d.sexo === 'M'
  const c = mujer
    ? { edad: 2.32888, col: 1.20904, hdl: -0.70833, sin: 2.76157, con: 2.82263, tab: 0.52873, dm: 0.69154, s0: 0.95012, media: 26.1931 }
    : { edad: 3.06117, col: 1.1237, hdl: -0.93263, sin: 1.93303, con: 1.99881, tab: 0.65451, dm: 0.57367, s0: 0.88936, media: 23.9802 }
  const suma =
    c.edad * ln(d.edad!) +
    c.col * ln(d.colesterol!) +
    c.hdl * ln(d.hdl!) +
    (d.tratamientoHA ? c.con : c.sin) * ln(d.sistolica!) +
    (d.tabaquismo ? c.tab : 0) +
    (d.diabetes ? c.dm : 0)
  const riesgo = Math.round((1 - Math.pow(c.s0, Math.exp(suma - c.media))) * 1000) / 10
  return riesgo >= 20 ? { riesgo, s: 'rojo', categoria: 'Alto' } : riesgo >= 10 ? { riesgo, s: 'amarillo', categoria: 'Intermedio' } : { riesgo, s: 'verde', categoria: 'Bajo' }
}

// ---------------------------------------------------------------------
// Tamizajes y vacunas del adulto (Cartilla Nacional de Salud y NOM)
// ---------------------------------------------------------------------
export type Regla = {
  clave: string
  tipo: 'tamizaje' | 'vacuna'
  nombre: string
  cada: number | null // meses; null = una sola vez (esquema)
  aplica: (p: { edad: number; sexo: 'H' | 'M'; c: Cronicos }) => boolean
  fuente: string
}
const riesgo = (c: Cronicos) => c.dm || c.has || c.obesidad || c.erc
export const REGLAS: Regla[] = [
  { clave: 'presion', tipo: 'tamizaje', nombre: 'Toma de presión arterial', cada: 12, aplica: ({ edad }) => edad >= 20, fuente: 'NOM-030' },
  { clave: 'glucosa', tipo: 'tamizaje', nombre: 'Detección de diabetes (glucosa o HbA1c)', cada: 36, aplica: ({ edad, c }) => edad >= 20 && !c.dm, fuente: 'NOM-015' },
  { clave: 'lipidos', tipo: 'tamizaje', nombre: 'Perfil de lípidos', cada: 60, aplica: ({ edad, c }) => edad >= 20 && !(c.dm || c.has || c.dislipidemia), fuente: 'NOM-037' },
  { clave: 'lipidos_control', tipo: 'tamizaje', nombre: 'Perfil de lípidos (control)', cada: 12, aplica: ({ c }) => c.dm || c.has || c.dislipidemia, fuente: 'NOM-037 / ADA' },
  { clave: 'hba1c_control', tipo: 'tamizaje', nombre: 'HbA1c de control', cada: 6, aplica: ({ c }) => c.dm, fuente: 'ADA 2025' },
  { clave: 'microalbuminuria', tipo: 'tamizaje', nombre: 'Albúmina/creatinina en orina', cada: 12, aplica: ({ c }) => c.dm || c.has || c.erc, fuente: 'ADA / KDIGO' },
  { clave: 'fondo_ojo', tipo: 'tamizaje', nombre: 'Fondo de ojo', cada: 12, aplica: ({ c }) => c.dm, fuente: 'NOM-015' },
  { clave: 'pie_diabetico', tipo: 'tamizaje', nombre: 'Revisión de pies (monofilamento)', cada: 12, aplica: ({ c }) => c.dm, fuente: 'NOM-015' },
  { clave: 'exploracion_mama', tipo: 'tamizaje', nombre: 'Exploración clínica de mama', cada: 12, aplica: ({ edad, sexo }) => sexo === 'M' && edad >= 25, fuente: 'NOM-041' },
  { clave: 'mastografia', tipo: 'tamizaje', nombre: 'Mastografía', cada: 24, aplica: ({ edad, sexo }) => sexo === 'M' && edad >= 40 && edad <= 69, fuente: 'NOM-041' },
  { clave: 'cacu', tipo: 'tamizaje', nombre: 'Papanicolaou o prueba de VPH', cada: 36, aplica: ({ edad, sexo }) => sexo === 'M' && edad >= 25 && edad <= 64, fuente: 'NOM-014' },
  { clave: 'prostata', tipo: 'tamizaje', nombre: 'Antígeno prostático (decisión compartida)', cada: 12, aplica: ({ edad, sexo }) => sexo === 'H' && edad >= 45 && edad <= 75, fuente: 'GPC / Cartilla' },
  { clave: 'colon', tipo: 'tamizaje', nombre: 'Sangre oculta en heces (cáncer colorrectal)', cada: 12, aplica: ({ edad }) => edad >= 50 && edad <= 75, fuente: 'GPC' },
  { clave: 'densitometria', tipo: 'tamizaje', nombre: 'Densitometría ósea', cada: 24, aplica: ({ edad, sexo }) => (sexo === 'M' && edad >= 65) || (sexo === 'H' && edad >= 70), fuente: 'GPC' },
  { clave: 'td', tipo: 'vacuna', nombre: 'Td (tétanos y difteria), refuerzo', cada: 120, aplica: ({ edad }) => edad >= 20, fuente: 'Cartilla' },
  { clave: 'influenza', tipo: 'vacuna', nombre: 'Influenza (cada temporada)', cada: 12, aplica: ({ edad, c }) => edad >= 60 || riesgo(c), fuente: 'Cartilla' },
  { clave: 'covid', tipo: 'vacuna', nombre: 'COVID-19 (anual)', cada: 12, aplica: ({ edad, c }) => edad >= 60 || riesgo(c), fuente: 'Cartilla' },
  { clave: 'neumococo', tipo: 'vacuna', nombre: 'Neumocócica', cada: null, aplica: ({ edad, c }) => edad >= 65 || c.dm || c.erc, fuente: 'Cartilla' },
  { clave: 'hepatitis_b', tipo: 'vacuna', nombre: 'Hepatitis B (esquema completo)', cada: null, aplica: ({ edad }) => edad >= 20, fuente: 'Cartilla' },
  { clave: 'sr', tipo: 'vacuna', nombre: 'Sarampión y rubéola (SR)', cada: null, aplica: ({ edad }) => edad >= 20 && edad <= 39, fuente: 'Cartilla' },
  { clave: 'zoster', tipo: 'vacuna', nombre: 'Herpes zóster (recombinante)', cada: null, aplica: ({ edad }) => edad >= 50, fuente: 'Recomendada; no está en la Cartilla' },
]
export const REGLA = Object.fromEntries(REGLAS.map((r) => [r.clave, r]))

const sumarMeses = (f: string, m: number) => {
  const d = new Date(`${f}T12:00:00Z`)
  d.setUTCMonth(d.getUTCMonth() + m)
  return d.toISOString().slice(0, 10)
}

// Semáforo de un tamizaje o vacuna a partir de su última fecha
export function estadoPrevencion(r: Regla, ultima: string | null, hoy: string): { s: Semaforo; texto: string; proxima: string | null } {
  if (!ultima) return { s: 'rojo', texto: 'Pendiente', proxima: null }
  if (r.cada === null) return { s: 'verde', texto: 'Aplicada', proxima: null }
  const proxima = sumarMeses(ultima, r.cada)
  if (proxima < hoy) return { s: 'rojo', texto: 'Vencido', proxima }
  if (proxima <= sumarMeses(hoy, 2)) return { s: 'amarillo', texto: 'Por vencer', proxima }
  return { s: 'verde', texto: 'Al día', proxima }
}

// Tamizajes que se cumplen solos con lo que ya está en el expediente
export const AUTOMATICOS: Record<string, string[]> = {
  presion: ['ta'],
  glucosa: ['glucosa', 'hba1c'],
  lipidos: ['colesterol', 'ldl'],
  lipidos_control: ['colesterol', 'ldl'],
  hba1c_control: ['hba1c'],
  microalbuminuria: ['acr'],
}

// Valores en el orden de la lista de analitos
export const ordenarValores = (v: Valores) => ANALITOS.filter((a) => v[a.clave] !== undefined).map((a) => [a.clave, v[a.clave]!] as [string, number])
