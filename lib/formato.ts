// Formatos de fecha y edad. Hora del centro de México (UTC−6, sin horario de verano),
// la misma de Chihuahua y la mayor parte del país.
export const ZONA = 'America/Mexico_City'
export const DESFASE = '-06:00'

export function fecha(valor: string | null | undefined) {
  if (!valor) return '—'
  if (/^\d{4}-\d{2}-\d{2}$/.test(valor)) {
    const [a, m, d] = valor.split('-')
    return `${d}/${m}/${a}`
  }
  return new Date(valor).toLocaleDateString('es-MX', { timeZone: ZONA })
}

export function fechaLarga(valor: string) {
  const d = /^\d{4}-\d{2}-\d{2}$/.test(valor) ? new Date(`${valor}T12:00:00${DESFASE}`) : new Date(valor)
  return d.toLocaleDateString('es-MX', { timeZone: ZONA, weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
}

export function fechaHora(valor: string | null | undefined) {
  if (!valor) return '—'
  return new Date(valor).toLocaleString('es-MX', { timeZone: ZONA, day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })
}

export const horaLocal = (iso: string) => new Date(iso).toLocaleTimeString('es-MX', { timeZone: ZONA, hour: '2-digit', minute: '2-digit', hour12: false })

export function edad(fechaNacimiento: string | null | undefined) {
  if (!fechaNacimiento) return null
  const [a, m, d] = fechaNacimiento.split('-').map(Number)
  const hoy = new Date(new Date().toLocaleString('en-US', { timeZone: ZONA }))
  let anios = hoy.getFullYear() - a
  if (hoy.getMonth() + 1 < m || (hoy.getMonth() + 1 === m && hoy.getDate() < d)) anios--
  return anios
}

// Momento actual (las páginas se generan en cada visita)
export function ahora() {
  return Date.now()
}

export const hoyLocal = () => new Date(ahora() - 6 * 3600 * 1000).toISOString().slice(0, 10)
export const sumarDias = (f: string, n: number) => {
  const d = new Date(`${f}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}
export const fechaLocalDe = (iso: string) => new Date(new Date(iso).getTime() - 6 * 3600 * 1000).toISOString().slice(0, 10)
