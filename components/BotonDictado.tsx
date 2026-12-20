'use client'

import { useEffect, useRef, useState } from 'react'
import { crearClienteNavegador } from '@/lib/supabase/client'

const MAX_SEGUNDOS = 240 // corta solo a los 4 minutos para no mandar audios enormes

type Estado = 'listo' | 'grabando' | 'procesando'

function tipoSoportado() {
  if (typeof MediaRecorder === 'undefined') return null
  for (const t of ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus']) {
    if (MediaRecorder.isTypeSupported(t)) return t
  }
  return ''
}

// Botón de micrófono: graba, manda el audio a la función "transcribir" y entrega el texto
export function BotonDictado({ alTexto }: { alTexto: (texto: string) => void }) {
  const [estado, setEstado] = useState<Estado>('listo')
  const [segundos, setSegundos] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const grabadora = useRef<MediaRecorder | null>(null)
  const trozos = useRef<Blob[]>([])
  const reloj = useRef<ReturnType<typeof setInterval> | null>(null)

  // Si se sale de la página grabando, suelta el micrófono
  useEffect(() => () => {
    if (reloj.current) clearInterval(reloj.current)
    grabadora.current?.stream.getTracks().forEach((t) => t.stop())
  }, [])

  async function empezar() {
    setError(null)
    const tipo = tipoSoportado()
    if (tipo === null || !navigator.mediaDevices?.getUserMedia) {
      setError('Este navegador no permite dictar. Usa Chrome, Edge o Safari actualizados.')
      return
    }
    let stream: MediaStream
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true })
    } catch {
      setError('No hay permiso para usar el micrófono. Actívalo en el candado de la barra de direcciones.')
      return
    }
    const g = tipo ? new MediaRecorder(stream, { mimeType: tipo }) : new MediaRecorder(stream)
    trozos.current = []
    g.ondataavailable = (e) => e.data.size > 0 && trozos.current.push(e.data)
    g.onstop = () => {
      stream.getTracks().forEach((t) => t.stop())
      if (reloj.current) clearInterval(reloj.current)
      void enviar(new Blob(trozos.current, { type: g.mimeType || tipo || 'audio/webm' }))
    }
    grabadora.current = g
    g.start()
    setSegundos(0)
    setEstado('grabando')
    reloj.current = setInterval(() => {
      setSegundos((s) => {
        if (s + 1 >= MAX_SEGUNDOS) detener()
        return s + 1
      })
    }, 1000)
  }

  function detener() {
    if (grabadora.current?.state === 'recording') grabadora.current.stop()
  }

  async function enviar(audio: Blob) {
    if (audio.size < 2000) {
      setEstado('listo')
      setError('No se escuchó nada. Intenta de nuevo, más cerca del micrófono.')
      return
    }
    setEstado('procesando')
    try {
      const { data } = await crearClienteNavegador().auth.getSession()
      const token = data.session?.access_token
      if (!token) throw new Error('Tu sesión terminó. Vuelve a entrar.')
      const fd = new FormData()
      fd.append('audio', new File([audio], 'dictado', { type: audio.type.split(';')[0] }))
      const r = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/transcribir`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, apikey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY! },
        body: fd,
      })
      const cuerpo = await r.json().catch(() => ({}))
      if (!r.ok) throw new Error(cuerpo.error ?? 'No se pudo transcribir el audio.')
      if (cuerpo.texto) alTexto(cuerpo.texto)
      else setError('No se reconoció texto en la grabación.')
    } catch (e) {
      // "Failed to fetch" / "Load failed": el navegador no llegó a la función (no publicada, CORS o sin internet)
      const msg = e instanceof Error ? e.message : ''
      setError(/fetch|load failed|network/i.test(msg) || !msg ? 'No se pudo conectar con el servicio de dictado.' : msg)
    } finally {
      setEstado('listo')
    }
  }

  const mmss = `${Math.floor(segundos / 60)}:${String(segundos % 60).padStart(2, '0')}`

  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      {estado === 'grabando' ? (
        <button type="button" onClick={detener} className="inline-flex items-center gap-1.5 rounded-md bg-red-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-red-700">
          <span className="h-2 w-2 animate-pulse rounded-full bg-white" aria-hidden />
          Detener · {mmss}
        </button>
      ) : (
        <button
          type="button"
          onClick={empezar}
          disabled={estado === 'procesando'}
          className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
          title="Dictar en este campo"
        >
          <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
            <rect x="9" y="3" width="6" height="11" rx="3" />
            <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
          </svg>
          {estado === 'procesando' ? 'Transcribiendo…' : 'Dictar'}
        </button>
      )}
      {error && <span role="alert" className="text-xs font-normal text-red-700">{error}</span>}
    </span>
  )
}
