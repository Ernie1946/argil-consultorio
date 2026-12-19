'use client'

import Link from 'next/link'
import { useCallback, useEffect, useRef, useState } from 'react'
import type { Diapositiva } from './diapositivas'

const ANCHO = 1920
const ALTO = 1080

// Muestra la presentación a pantalla completa: flechas, teclado, deslizar con el dedo y pantalla completa.
export default function Visor({ diapositivas }: { diapositivas: Diapositiva[] }) {
  const total = diapositivas.length
  const [actual, setActual] = useState(0)
  const [escala, setEscala] = useState(0)
  const marco = useRef<HTMLDivElement>(null)
  const toque = useRef<number | null>(null)

  const ir = useCallback((n: number) => {
    const i = Math.max(0, Math.min(total - 1, n))
    setActual(i)
    history.replaceState(null, '', `#${diapositivas[i].id}`)
  }, [total, diapositivas])

  // Abre en la diapositiva del enlace (#precio, #contacto…) y sigue los cambios de la dirección
  useEffect(() => {
    const leer = () => {
      const i = diapositivas.findIndex((d) => d.id === location.hash.slice(1))
      if (i >= 0) setActual(i)
    }
    leer()
    window.addEventListener('hashchange', leer)
    return () => window.removeEventListener('hashchange', leer)
  }, [diapositivas])

  // Ajusta la diapositiva (1920×1080) al tamaño de la pantalla
  useEffect(() => {
    const el = marco.current
    if (!el) return
    const medir = () => setEscala(Math.min(el.clientWidth / ANCHO, el.clientHeight / ALTO))
    medir()
    const ro = new ResizeObserver(medir)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (['ArrowRight', 'PageDown', ' ', 'Enter'].includes(e.key)) { e.preventDefault(); ir(actual + 1) }
      else if (['ArrowLeft', 'PageUp', 'Backspace'].includes(e.key)) { e.preventDefault(); ir(actual - 1) }
      else if (e.key === 'Home') ir(0)
      else if (e.key === 'End') ir(total - 1)
      else if (e.key === 'f') pantallaCompleta()
    }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [actual, ir, total])

  const d = diapositivas[actual]

  return (
    <div className="fixed inset-0 flex flex-col bg-[#0b1c20] text-white">
      <div
        ref={marco}
        className="relative flex-1 overflow-hidden"
        onTouchStart={(e) => { toque.current = e.touches[0].clientX }}
        onTouchEnd={(e) => {
          if (toque.current === null) return
          const dx = e.changedTouches[0].clientX - toque.current
          toque.current = null
          if (Math.abs(dx) > 40) ir(actual + (dx < 0 ? 1 : -1))
        }}
      >
        {/* Se dibuja desde el servidor (para Google) y se muestra al medir la pantalla */}
        <div
            className="deck absolute left-1/2 top-1/2 shadow-2xl"
            style={{ width: ANCHO, height: ALTO, transform: `translate(-50%, -50%) scale(${escala || 0.3})`, visibility: escala ? 'visible' : 'hidden' }}
          >
            <section
              key={d.id}
              id={d.id}
              className={d.clase}
              aria-roledescription="diapositiva"
              aria-label={`${actual + 1} de ${total}: ${d.titulo}`}
              dangerouslySetInnerHTML={{ __html: d.html }}
            />
          </div>
        {/* Zonas para avanzar y retroceder con un clic */}
        <button aria-label="Anterior" className="absolute inset-y-0 left-0 w-1/5 cursor-w-resize" onClick={() => ir(actual - 1)} />
        <button aria-label="Siguiente" className="absolute inset-y-0 right-0 w-1/5 cursor-e-resize" onClick={() => ir(actual + 1)} />
      </div>

      {/* Índice para lectores de pantalla y buscadores */}
      <nav className="sr-only" aria-label="Índice de la presentación">
        <ol>
          {diapositivas.map((x, i) => (
            <li key={x.id}><a href={`#${x.id}`} onClick={() => ir(i)}>{x.titulo}</a></li>
          ))}
        </ol>
      </nav>

      <nav className="flex items-center gap-2 px-3 py-2 text-sm sm:gap-3 sm:px-4">
        <Link href="/" className="hidden rounded px-2 py-1 text-white/70 hover:text-white sm:inline">ARGIL Consultorio</Link>
        <div className="flex flex-1 items-center justify-center gap-2">
          <button onClick={() => ir(actual - 1)} disabled={actual === 0} className="rounded-md px-3 py-1.5 hover:bg-white/10 disabled:opacity-30" aria-label="Anterior">←</button>
          <span className="min-w-16 text-center tabular-nums text-white/80">{actual + 1} / {total}</span>
          <button onClick={() => ir(actual + 1)} disabled={actual === total - 1} className="rounded-md px-3 py-1.5 hover:bg-white/10 disabled:opacity-30" aria-label="Siguiente">→</button>
        </div>
        <button onClick={pantallaCompleta} className="hidden rounded-md px-2 py-1.5 text-white/70 hover:bg-white/10 hover:text-white sm:inline" title="Pantalla completa (tecla F)">⛶</button>
        <Link href="/registro" className="rounded-md bg-[#2CC28F] px-3 py-1.5 font-medium text-[#0E2429] hover:bg-[#3fd6a2]">Probar gratis</Link>
      </nav>
      <p className="pb-2 text-center text-xs text-white/50 landscape:hidden sm:hidden">Gira el teléfono para verla más grande</p>
    </div>
  )
}

function pantallaCompleta() {
  if (document.fullscreenElement) document.exitFullscreen()
  else document.documentElement.requestFullscreen?.().catch(() => {})
}
