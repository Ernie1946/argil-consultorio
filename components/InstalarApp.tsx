'use client'

import { useEffect, useState, useSyncExternalStore } from 'react'

type Dispositivo = 'iphone' | 'android' | 'compu' | 'mac'
type EventoInstalar = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> }

const PESTANAS: { id: Dispositivo; texto: string }[] = [
  { id: 'iphone', texto: 'iPhone / iPad' },
  { id: 'android', texto: 'Android' },
  { id: 'compu', texto: 'Computadora (Chrome / Edge)' },
  { id: 'mac', texto: 'Mac (Safari)' },
]

// Qué dispositivo y modo detecta el navegador (en el servidor: desconocido)
function leerEntorno(): string {
  const ua = navigator.userAgent
  const ipad = navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1
  const disp: Dispositivo = /iPhone|iPad|iPod/.test(ua) || ipad ? 'iphone' : /Android/.test(ua) ? 'android' : /Macintosh/.test(ua) && /Safari/.test(ua) && !/Chrome|Edg|Firefox/.test(ua) ? 'mac' : 'compu'
  const app = window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true
  return `${disp}|${app ? 'app' : 'web'}`
}
const suscribir = (cb: () => void) => {
  const mq = window.matchMedia('(display-mode: standalone)')
  mq.addEventListener('change', cb)
  return () => mq.removeEventListener('change', cb)
}

const Compartir = () => (
  <svg viewBox="0 0 24 24" className="inline h-5 w-5 -translate-y-0.5 text-sky-700" fill="none" stroke="currentColor" strokeWidth="2" aria-label="ícono Compartir">
    <path d="M12 3v12M7 8l5-5 5 5" />
    <path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" />
  </svg>
)
const Menu = () => <span className="inline-block rounded border border-slate-300 px-1.5 font-bold leading-tight" aria-label="menú de tres puntos">⋮</span>

function Pasos({ d }: { d: Dispositivo }) {
  const pasos: Record<Dispositivo, React.ReactNode[]> = {
    iphone: [
      <>Abre <strong>consultorio.argil.org</strong> en <strong>Safari</strong>.</>,
      <>Toca el botón <strong>Compartir</strong> <Compartir /> (abajo en el iPhone, arriba en el iPad).</>,
      <>Desliza y elige <strong>Agregar a inicio</strong> (o «Agregar a pantalla de inicio»). Si no aparece, toca <strong>Ver más</strong>.</>,
      <>Toca <strong>Agregar</strong>. El ícono de ARGIL queda junto a tus otras apps.</>,
    ],
    android: [
      <>Abre <strong>consultorio.argil.org</strong> en <strong>Chrome</strong>.</>,
      <>Toca el menú <Menu /> arriba a la derecha.</>,
      <>Elige <strong>Instalar app</strong> o <strong>Agregar a la pantalla principal</strong>.</>,
      <>Confirma con <strong>Instalar</strong>. El ícono aparece en tu pantalla y en tus aplicaciones.</>,
    ],
    compu: [
      <>Abre <strong>consultorio.argil.org</strong> en <strong>Chrome</strong> o <strong>Edge</strong> (Windows o Mac).</>,
      <>En la barra de direcciones, a la derecha, haz clic en el ícono de <strong>instalar</strong> (una pantalla con una flecha).</>,
      <>Si no lo ves: menú <Menu /> → <strong>Transmitir, guardar y compartir → Instalar página como app</strong> (en Edge: <strong>Aplicaciones → Instalar este sitio como aplicación</strong>).</>,
      <>Haz clic en <strong>Instalar</strong>. Se abre en su propia ventana y queda en el escritorio, el menú Inicio o el Dock.</>,
    ],
    mac: [
      <>Abre <strong>consultorio.argil.org</strong> en <strong>Safari</strong>.</>,
      <>En el menú de arriba, elige <strong>Archivo → Agregar al Dock</strong> (también con el botón Compartir <Compartir />).</>,
      <>Haz clic en <strong>Agregar</strong>. El ícono queda en el Dock y en Aplicaciones.</>,
    ],
  }
  return (
    <ol className="space-y-3">
      {pasos[d].map((p, i) => (
        <li key={i} className="flex gap-3">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-sky-700 text-sm font-semibold text-white">{i + 1}</span>
          <span className="pt-0.5 text-slate-700">{p}</span>
        </li>
      ))}
    </ol>
  )
}

// Guía para instalar ARGIL Consultorio como app (ícono en celular, tableta o computadora)
export function InstalarApp() {
  const entorno = useSyncExternalStore(suscribir, leerEntorno, () => 'compu|web')
  const [disp, modo] = entorno.split('|') as [Dispositivo, 'app' | 'web']
  const [elegido, setElegido] = useState<Dispositivo | null>(null)
  const [evento, setEvento] = useState<EventoInstalar | null>(null)
  const [instalada, setInstalada] = useState(false)

  // Chrome y Edge permiten instalar con un botón (iPhone y Safari no)
  useEffect(() => {
    const antes = (e: Event) => {
      e.preventDefault()
      setEvento(e as EventoInstalar)
    }
    const listo = () => setInstalada(true)
    window.addEventListener('beforeinstallprompt', antes)
    window.addEventListener('appinstalled', listo)
    return () => {
      window.removeEventListener('beforeinstallprompt', antes)
      window.removeEventListener('appinstalled', listo)
    }
  }, [])

  if (modo === 'app' || instalada)
    return (
      <p className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
        ✓ {instalada ? 'Listo: ARGIL Consultorio quedó instalado. Ábrelo desde su ícono.' : 'Ya estás usando ARGIL Consultorio como app.'}
      </p>
    )

  const activo = elegido ?? disp
  return (
    <div className="space-y-4">
      {evento && (
        <div className="flex flex-wrap items-center gap-3 rounded-lg border border-sky-200 bg-sky-50 p-3">
          <p className="text-sm text-sky-900">Tu navegador permite instalarlo con un clic.</p>
          <button
            type="button"
            onClick={async () => {
              await evento.prompt()
              const r = await evento.userChoice
              if (r.outcome === 'accepted') setInstalada(true)
              setEvento(null)
            }}
            className="rounded-lg bg-sky-700 px-4 py-2 text-sm font-medium text-white hover:bg-sky-800"
          >
            Instalar ahora
          </button>
        </div>
      )}
      <div role="tablist" aria-label="Dispositivo" className="flex flex-wrap gap-1">
        {PESTANAS.map((t) => (
          <button
            key={t.id}
            role="tab"
            type="button"
            aria-selected={activo === t.id}
            onClick={() => setElegido(t.id)}
            className={`rounded-md px-3 py-1.5 text-sm font-medium ${activo === t.id ? 'bg-sky-700 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}
          >
            {t.texto}
            {t.id === disp && ' · este equipo'}
          </button>
        ))}
      </div>
      <Pasos d={activo} />
      <p className="text-xs text-slate-500">Es la misma cuenta en todos tus equipos: instálalo en el celular, la tableta y la computadora del consultorio. No ocupa espacio como una app de tienda y se actualiza solo.</p>
    </div>
  )
}
