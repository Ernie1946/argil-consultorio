'use client'

import { useState } from 'react'

// Abre WhatsApp con el recordatorio y el enlace para confirmar o cancelar
export function BotonWhatsApp({ accion }: { accion: () => Promise<{ url?: string; error?: string }> }) {
  const [estado, setEstado] = useState<{ error?: string; url?: string; cargando?: boolean }>({})
  async function abrir() {
    // La ventana se abre en el clic para que el navegador no la bloquee
    const ventana = window.open('', '_blank')
    setEstado({ cargando: true })
    const r = await accion()
    if (r.url && ventana) {
      ventana.location.href = r.url
      setEstado({})
    } else {
      ventana?.close()
      setEstado(r.url ? { url: r.url } : { error: r.error ?? 'No se pudo preparar el mensaje.' })
    }
  }
  return (
    <span className="inline-flex items-center gap-1">
      <button type="button" onClick={abrir} disabled={estado.cargando} className="rounded-md border border-green-600 px-2 py-1 text-xs font-medium text-green-700 hover:bg-green-50 disabled:opacity-50">
        {estado.cargando ? 'Preparando…' : 'WhatsApp'}
      </button>
      {estado.url && (
        <a href={estado.url} target="_blank" rel="noopener noreferrer" className="text-xs text-green-700 underline">
          Abrir WhatsApp
        </a>
      )}
      {estado.error && (
        <span role="alert" className="text-xs text-red-700">
          {estado.error}
        </span>
      )}
    </span>
  )
}
