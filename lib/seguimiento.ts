import { crearClienteServidor } from '@/lib/supabase/server'
import { detectarCronicos, evaluar, framingham, REGLAS, AUTOMATICOS, estadoPrevencion, ldlFriedewald, type Cronicos, type Indicador, type Semaforo, type Valores } from '@/lib/clinica'
import { imc, type Paciente } from '@/lib/consultorio'
import { edad, fechaLocalDe, hoyLocal } from '@/lib/formato'

export type Punto = { fecha: string; valor: number; valor2?: number }
export type Resultado = {
  id: string
  fecha: string
  estudio: string
  valores: Valores
  interpretacion: string | null
  archivo_path: string | null
  archivo_nombre: string | null
  archivo_tipo: string | null
  orden_id: string | null
  creado_en: string
}

export const INDICADORES: { clave: Indicador; nombre: string; unidad: string }[] = [
  { clave: 'ta', nombre: 'Presión arterial', unidad: 'mmHg' },
  { clave: 'peso', nombre: 'Peso', unidad: 'kg' },
  { clave: 'imc', nombre: 'IMC', unidad: 'kg/m²' },
  { clave: 'glucosa', nombre: 'Glucosa en ayuno', unidad: 'mg/dL' },
  { clave: 'hba1c', nombre: 'HbA1c', unidad: '%' },
  { clave: 'ldl', nombre: 'Colesterol LDL', unidad: 'mg/dL' },
  { clave: 'hdl', nombre: 'Colesterol HDL', unidad: 'mg/dL' },
  { clave: 'trigliceridos', nombre: 'Triglicéridos', unidad: 'mg/dL' },
  { clave: 'tfg', nombre: 'TFG', unidad: 'mL/min/1.73 m²' },
  { clave: 'acr', nombre: 'Albúmina/creatinina', unidad: 'mg/g' },
]

// Todo lo que necesita el seguimiento de un paciente, en una sola carga
export async function cargarSeguimiento(p: Paciente) {
  const supabase = await crearClienteServidor()
  const [{ data: citas }, { data: notas }, { data: res }, { data: perfil }, { data: prev }] = await Promise.all([
    supabase.from('cita').select('inicio, signos').eq('paciente_id', p.id).not('signos', 'is', null).order('inicio'),
    supabase.from('nota').select('diagnosticos').eq('paciente_id', p.id).eq('estado', 'firmada'),
    supabase.from('resultado').select('*').eq('paciente_id', p.id).order('fecha'),
    supabase.from('perfil_clinico').select('tabaquismo, tratamiento_ha').eq('paciente_id', p.id).maybeSingle(),
    supabase.from('prevencion').select('id, clave, fecha, nota').eq('paciente_id', p.id).order('fecha', { ascending: false }),
  ])
  const resultados = (res ?? []) as Resultado[]
  const claves = (notas ?? []).flatMap((n) => (n.diagnosticos as { clave: string }[]).map((d) => d.clave))
  const c: Cronicos = detectarCronicos(claves)
  const años = edad(p.fecha_nacimiento)

  // Series en el tiempo
  const series: Record<Indicador, Punto[]> = { peso: [], imc: [], ta: [], glucosa: [], hba1c: [], ldl: [], hdl: [], trigliceridos: [], tfg: [], acr: [] }
  for (const ci of (citas ?? []) as { inicio: string; signos: Record<string, string> }[]) {
    const f = fechaLocalDe(ci.inicio)
    const s = ci.signos
    if (Number(s.peso_kg) > 0) series.peso.push({ fecha: f, valor: Number(s.peso_kg) })
    const i = imc(s)
    if (i) series.imc.push({ fecha: f, valor: i })
    const ta = /^(\d{2,3})\/(\d{2,3})$/.exec(s.ta ?? '')
    if (ta) series.ta.push({ fecha: f, valor: Number(ta[1]), valor2: Number(ta[2]) })
  }
  for (const r of resultados) {
    const v = r.valores
    const ldl = v.ldl ?? ldlFriedewald(v)
    for (const k of ['glucosa', 'hba1c', 'hdl', 'trigliceridos', 'tfg', 'acr'] as const) if (v[k]) series[k].push({ fecha: r.fecha, valor: v[k]! })
    if (ldl) series.ldl.push({ fecha: r.fecha, valor: ldl })
  }

  // Último valor de cada indicador con su semáforo
  const ultimo = (k: Indicador) => series[k].at(-1) ?? null
  const indicadores = INDICADORES.map((d) => {
    const u = ultimo(d.clave)
    const e = u && d.clave !== 'peso' && (p.sexo || d.clave !== 'hdl') ? evaluar(d.clave, u.valor, c, p.sexo ?? 'H', u.valor2) : null
    return { ...d, ultimo: u, s: (e?.s ?? 'gris') as Semaforo, meta: e?.meta ?? '', puntos: series[d.clave] }
  })

  // Riesgo cardiovascular con los valores más recientes
  const ultimoValor = (k: string) => [...resultados].reverse().find((r) => r.valores[k])?.valores[k]
  const riesgo = !p.sexo
    ? { falta: ['sexo del paciente'] }
    : framingham({
    edad: años,
    sexo: p.sexo,
    colesterol: ultimoValor('colesterol'),
    hdl: ultimoValor('hdl'),
    sistolica: ultimo('ta')?.valor,
    tratamientoHA: perfil?.tratamiento_ha ?? false,
    tabaquismo: perfil?.tabaquismo ?? false,
    diabetes: c.dm,
  })

  // Tamizajes y vacunas: lo registrado y lo que ya consta en el expediente
  const hoy = hoyLocal()
  const registros = (prev ?? []) as { id: string; clave: string; fecha: string; nota: string | null }[]
  const fechaAuto = (clave: string) => {
    const fuentes = AUTOMATICOS[clave]
    if (!fuentes) return null
    const fechas: string[] = []
    if (fuentes.includes('ta') && series.ta.length) fechas.push(series.ta.at(-1)!.fecha)
    for (const r of resultados) if (fuentes.some((k) => k !== 'ta' && r.valores[k])) fechas.push(r.fecha)
    return fechas.sort().at(-1) ?? null
  }
  const prevencion =
    años === null || !p.sexo
      ? []
      : REGLAS.filter((r) => r.aplica({ edad: años, sexo: p.sexo!, c })).map((r) => {
          const propios = registros.filter((x) => x.clave === r.clave)
          const auto = fechaAuto(r.clave)
          const ultima = [propios[0]?.fecha, auto].filter(Boolean).sort().at(-1) ?? null
          return { regla: r, registros: propios, auto, ultima, ...estadoPrevencion(r, ultima, hoy) }
        })

  return { c, años, resultados, indicadores, riesgo, perfil: perfil ?? { tabaquismo: false, tratamiento_ha: false }, prevencion }
}
