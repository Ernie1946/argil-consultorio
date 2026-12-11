'use client'

import { useEffect, useState } from 'react'
import { claseCampo, claseEtiqueta } from '@/lib/estilos'

// Caja de búsqueda con resultados al escribir (CIE-10, medicamentos)
export function Buscador<T>({
  etiqueta,
  placeholder,
  minimo = 2,
  buscar,
  clave,
  render,
  alElegir,
}: {
  etiqueta: string
  placeholder: string
  minimo?: number
  buscar: (q: string) => Promise<T[]>
  clave: (x: T) => string
  render: (x: T) => React.ReactNode
  alElegir: (x: T) => void
}) {
  const [consulta, setConsulta] = useState('')
  const [resultados, setResultados] = useState<T[]>([])
  const [buscando, setBuscando] = useState(false)

  useEffect(() => {
    const q = consulta.trim()
    if (q.length < minimo) return
    let vigente = true
    const t = setTimeout(async () => {
      setBuscando(true)
      const r = await buscar(q)
      if (vigente) {
        setResultados(r)
        setBuscando(false)
      }
    }, 300)
    return () => {
      vigente = false
      clearTimeout(t)
    }
  }, [consulta, buscar, minimo])

  const visibles = consulta.trim().length < minimo ? [] : resultados
  return (
    <div className="relative">
      <label className={claseEtiqueta}>
        {etiqueta}
        <input
          type="search"
          value={consulta}
          onChange={(e) => setConsulta(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()}
          placeholder={placeholder}
          className={claseCampo}
        />
      </label>
      {buscando && <p className="mt-1 text-xs text-slate-500">Buscando…</p>}
      {!buscando && consulta.trim().length >= minimo && visibles.length === 0 && <p className="mt-1 text-xs text-slate-500">Sin resultados.</p>}
      {visibles.length > 0 && (
        <ul role="listbox" aria-label={`Resultados: ${etiqueta}`} className="absolute z-10 mt-1 max-h-64 w-full overflow-y-auto rounded-lg border border-slate-200 bg-white text-sm shadow-lg">
          {visibles.map((r) => (
            <li key={clave(r)}>
              <button
                type="button"
                role="option"
                aria-selected={false}
                onClick={() => {
                  alElegir(r)
                  setConsulta('')
                  setResultados([])
                }}
                className="w-full px-3 py-1.5 text-left hover:bg-sky-50"
              >
                {render(r)}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
