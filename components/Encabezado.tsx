import Link from 'next/link'
import { RecordatorioInstalar } from '@/components/RecordatorioInstalar'
import type { Contexto } from '@/lib/contexto'
import { salir, elegirMedico } from '@/app/acciones-generales'
import { ahora } from '@/lib/formato'

// Barra superior: secciones, consultorio activo y salida
export function Encabezado({ ctx, activo }: { ctx: Contexto; activo?: 'agenda' | 'pacientes' | 'perfil' | 'indicadores' | 'suscripcion' }) {
  const m = ctx.medico
  const enlace = (id: typeof activo, href: string, texto: string) => (
    <Link href={href} className={`rounded-md px-3 py-1.5 text-sm font-medium ${activo === id ? 'bg-sky-700 text-white' : 'text-slate-700 hover:bg-slate-100'}`}>
      {texto}
    </Link>
  )
  const diasPrueba = m ? Math.ceil((new Date(`${m.prueba_hasta}T23:59:59-06:00`).getTime() - ahora()) / 86400000) : null
  return (
    <header className="no-imprimir border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-2 px-4 py-2">
        <Link href="/" className="mr-2 text-sm font-semibold text-sky-800">
          ARGIL Consultorio
        </Link>
        {m && (
          <nav className="flex flex-wrap gap-1">
            {enlace('agenda', '/agenda', 'Agenda')}
            {enlace('pacientes', '/pacientes', 'Pacientes')}
            {ctx.es_medico && enlace('indicadores', '/indicadores', 'Indicadores')}
            {ctx.es_medico && enlace('perfil', '/perfil', 'Mi consultorio')}
          </nav>
        )}
        <div className="ml-auto flex flex-wrap items-center gap-2 text-sm text-slate-600">
          {!ctx.es_medico && ctx.medicos.length > 1 && m ? (
            <form action={elegirMedico} className="flex items-center gap-1">
              <select name="medico" defaultValue={m.id} aria-label="Consultorio" className="rounded-md border border-slate-300 px-2 py-1 text-sm">
                {ctx.medicos.map((x) => (
                  <option key={x.id} value={x.id}>
                    Dr(a). {x.nombre}
                  </option>
                ))}
              </select>
              <button className="rounded-md border border-slate-300 px-2 py-1 hover:bg-slate-50">Cambiar</button>
            </form>
          ) : (
            m && !ctx.es_medico && <span>Asistente de Dr(a). {m.nombre} {m.apellidos}</span>
          )}
          <Link href="/manual" className="rounded-md px-2 py-1 text-slate-600 hover:bg-slate-100 hover:text-slate-900">
            Ayuda
          </Link>
          <span className="hidden sm:inline">{ctx.correo}</span>
          <form action={salir}>
            <button className="rounded-md border border-slate-300 px-2 py-1 hover:bg-slate-50">Salir</button>
          </form>
        </div>
      </div>
      {m && !ctx.acceso && (
        <p role="alert" className="bg-red-100 px-4 py-1.5 text-center text-sm text-red-900" data-sin-acceso>
          {ctx.es_medico ? (
            <>
              Tu periodo de prueba terminó. Puedes consultar e imprimir todo; para seguir capturando{' '}
              <Link href="/suscripcion" className="font-semibold underline">
                activa tu suscripción
              </Link>
              .
            </>
          ) : (
            'La suscripción del consultorio no está vigente: puedes consultar, pero no capturar. Avísale a tu médico.'
          )}
        </p>
      )}
      {ctx.es_medico && ctx.acceso && !ctx.suscripcion?.estado.match(/^(active|trialing|past_due)$/) && diasPrueba !== null && diasPrueba > 0 && diasPrueba <= 31 && (
        <p className={`px-4 py-1 text-center text-xs ${diasPrueba > 5 ? 'bg-sky-50 text-sky-900' : 'bg-amber-100 text-amber-900'}`}>
          Periodo de prueba: te quedan {diasPrueba} {diasPrueba === 1 ? 'día' : 'días'}.{' '}
          <Link href="/suscripcion" className="font-medium underline">
            Activar suscripción
          </Link>
        </p>
      )}
      {ctx.es_medico && ctx.suscripcion?.estado === 'past_due' && (
        <p role="alert" className="bg-amber-100 px-4 py-1 text-center text-xs text-amber-900">
          No se pudo cobrar tu suscripción.{' '}
          <Link href="/suscripcion" className="font-medium underline">
            Actualiza tu tarjeta
          </Link>{' '}
          para no perder la captura.
        </p>
      )}
      {m && <RecordatorioInstalar />}
    </header>
  )
}

export function Pagina({ children }: { children: React.ReactNode }) {
  return <main className="mx-auto max-w-6xl space-y-4 px-4 py-5">{children}</main>
}
