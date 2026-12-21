'use client'

import Link from 'next/link'
import { useSyncExternalStore } from 'react'

const CLAVE = 'argil-recordatorio-instalar'
const DIAS_SILENCIO = 30

// Se muestra solo si se usa desde el navegador (no instalada) y no se cerró en los últimos 30 días
function leer(): boolean {
  const app = window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true
  if (app) return false
  try {
    const cerrado = Number(localStorage.getItem(CLAVE) ?? 0)
    return Date.now() - cerrado > DIAS_SILENCIO * 86400000
  } catch {
    return true
  }
}
function suscribir(cb: () => void) {
  const mq = window.matchMedia('(display-mode: standalone)')
  mq.addEventListener('change', cb)
  window.addEventListener('storage', cb)
  window.addEventListener('argil-recordatorio', cb)
  return () => {
    mq.removeEventListener('change', cb)
    window.removeEventListener('storage', cb)
    window.removeEventListener('argil-recordatorio', cb)
  }
}

// Aviso discreto para instalar la app en el equipo que se está usando
export function RecordatorioInstalar() {
  const mostrar = useSyncExternalStore(suscribir, leer, () => false)
  if (!mostrar) return null
  return (
    <p className="flex items-center justify-center gap-2 bg-sky-50 px-4 py-1.5 text-xs text-sky-900 print:hidden">
      <span>
        📲 Instala ARGIL Consultorio en este equipo para abrirlo desde un ícono.{' '}
        <Link href="/manual#instalar" className="font-medium underline">
          Cómo instalarlo
        </Link>
      </span>
      <button
        type="button"
        aria-label="Cerrar el aviso"
        title="No mostrar por 30 días en este equipo"
        onClick={() => {
          try {
            localStorage.setItem(CLAVE, String(Date.now()))
          } catch {}
          window.dispatchEvent(new Event('argil-recordatorio'))
        }}
        className="rounded px-1.5 text-sky-700 hover:bg-sky-100"
      >
        ✕
      </button>
    </p>
  )
}
