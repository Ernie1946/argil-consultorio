import type { Punto } from '@/lib/seguimiento'
import { fecha as f } from '@/lib/formato'

// Gráfica de tendencia en SVG (se dibuja en el servidor, también se imprime)
export function Grafica({ puntos, unidad, doble }: { puntos: Punto[]; unidad: string; doble?: boolean }) {
  if (puntos.length === 0) return <p className="text-xs text-slate-400">Sin datos todavía</p>
  const W = 320
  const H = 110
  const m = { i: 34, d: 8, a: 10, b: 20 }
  const valores = puntos.flatMap((p) => (doble && p.valor2 !== undefined ? [p.valor, p.valor2] : [p.valor]))
  let min = Math.min(...valores)
  let max = Math.max(...valores)
  if (min === max) {
    min -= 1
    max += 1
  }
  const pad = (max - min) * 0.15
  min -= pad
  max += pad
  const t0 = new Date(puntos[0].fecha).getTime()
  const t1 = new Date(puntos.at(-1)!.fecha).getTime()
  const x = (p: Punto, i: number) => m.i + (t1 === t0 ? (puntos.length === 1 ? (W - m.i - m.d) / 2 : (i / (puntos.length - 1)) * (W - m.i - m.d)) : ((new Date(p.fecha).getTime() - t0) / (t1 - t0)) * (W - m.i - m.d))
  const y = (v: number) => m.a + (1 - (v - min) / (max - min)) * (H - m.a - m.b)
  const linea = (k: 'valor' | 'valor2') =>
    puntos
      .filter((p) => p[k] !== undefined)
      .map((p, i) => `${i ? 'L' : 'M'}${x(p, puntos.indexOf(p)).toFixed(1)},${y(p[k]!).toFixed(1)}`)
      .join(' ')
  const r = (v: number) => (Math.abs(v) >= 100 ? Math.round(v) : Math.round(v * 10) / 10)
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={`Tendencia: ${puntos.map((p) => `${f(p.fecha)} ${p.valor}${p.valor2 ? '/' + p.valor2 : ''}`).join(', ')} ${unidad}`}>
      {[max - pad, (max + min) / 2, min + pad].map((v) => (
        <g key={v}>
          <line x1={m.i} x2={W - m.d} y1={y(v)} y2={y(v)} stroke="#e2e8f0" strokeWidth="1" />
          <text x={m.i - 4} y={y(v) + 3} textAnchor="end" fontSize="9" fill="#64748b">
            {r(v)}
          </text>
        </g>
      ))}
      <path d={linea('valor')} fill="none" stroke="#0369a1" strokeWidth="2" />
      {doble && <path d={linea('valor2')} fill="none" stroke="#7c3aed" strokeWidth="2" />}
      {puntos.map((p, i) => (
        <g key={i}>
          <circle cx={x(p, i)} cy={y(p.valor)} r="3" fill="#0369a1" />
          {doble && p.valor2 !== undefined && <circle cx={x(p, i)} cy={y(p.valor2)} r="3" fill="#7c3aed" />}
        </g>
      ))}
      <text x={m.i} y={H - 5} fontSize="9" fill="#64748b">
        {f(puntos[0].fecha)}
      </text>
      {puntos.length > 1 && (
        <text x={W - m.d} y={H - 5} fontSize="9" fill="#64748b" textAnchor="end">
          {f(puntos.at(-1)!.fecha)}
        </text>
      )}
    </svg>
  )
}

export function Semaforo({ s, children }: { s: 'verde' | 'amarillo' | 'rojo' | 'gris'; children: React.ReactNode }) {
  const c = { verde: 'bg-emerald-100 text-emerald-900', amarillo: 'bg-amber-100 text-amber-900', rojo: 'bg-red-100 text-red-800', gris: 'bg-slate-100 text-slate-600' }[s]
  const p = { verde: 'bg-emerald-500', amarillo: 'bg-amber-400', rojo: 'bg-red-500', gris: 'bg-slate-300' }[s]
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${c}`} data-semaforo={s}>
      <span className={`h-2 w-2 rounded-full ${p}`} aria-hidden />
      {children}
    </span>
  )
}
