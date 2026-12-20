import Link from 'next/link'
import { BotonImprimir } from '@/components/BotonImprimir'
import { urlLogo } from '@/lib/logo'
import { edad, fecha, fechaHora } from '@/lib/formato'
import type { Medico, Paciente } from '@/lib/consultorio'

// Hoja imprimible tamaño carta con membrete del médico (Art. 64 RIS / NOM-004)
export async function Hoja({
  m,
  p,
  titulo,
  folio,
  emitida,
  anulada,
  volver,
  children,
  pie,
}: {
  m: Medico
  p: Paciente
  titulo: string
  folio?: string
  emitida: string
  anulada?: string | null
  volver: string
  children: React.ReactNode
  pie?: React.ReactNode
}) {
  const logo = await urlLogo(m.logo_path)
  const años = edad(p.fecha_nacimiento)
  return (
    <main className="min-h-screen bg-slate-200 py-6 print:bg-white print:py-0">
      <div className="no-imprimir mx-auto mb-3 flex max-w-[8.5in] items-center gap-3 px-2">
        <Link href={volver} className="text-sm text-sky-700 hover:underline">
          ← Volver
        </Link>
        <div className="ml-auto">{!anulada && <BotonImprimir />}</div>
      </div>
      <article className="relative mx-auto flex min-h-[10in] max-w-[8.5in] flex-col bg-white p-[0.6in] text-[13px] leading-snug text-slate-900 shadow print:min-h-0 print:max-w-none print:p-0 print:shadow-none">
        {anulada && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <span className="-rotate-30 text-7xl font-bold text-red-600/30">ANULADA</span>
          </div>
        )}
        <header className="flex items-start gap-4 border-b-2 border-sky-800 pb-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {logo && <img src={logo} alt="" className="h-20 w-auto max-w-[1.6in] object-contain" />}
          <div className="flex-1">
            <p className="text-lg font-bold text-sky-900">
              Dr(a). {m.nombre} {m.apellidos}
            </p>
            <p className="font-medium">{m.especialidad}</p>
            <p>
              {m.universidad && `${m.universidad} · `}Céd. Prof. {m.cedula}
              {m.cedula_especialidad && ` · Céd. Esp. ${m.cedula_especialidad}`}
            </p>
          </div>
          <div className="text-right">
            <p className="text-base font-semibold uppercase tracking-wide">{titulo}</p>
            {folio && <p className="font-mono">{folio}</p>}
            <p>{fecha(emitida)}</p>
          </div>
        </header>
        <section className="grid grid-cols-[auto_1fr_auto_auto] gap-x-3 gap-y-0.5 border-b border-slate-300 py-2">
          <span className="font-medium">Paciente:</span>
          <span>
            {p.nombre} {p.apellidos}
          </span>
          <span className="font-medium">Fecha de nac.:</span>
          <span>{p.fecha_nacimiento ? `${fecha(p.fecha_nacimiento)} (${años} años)` : '—'}</span>
          <span className="font-medium">Expediente:</span>
          <span>{p.expediente}</span>
          <span className="font-medium">Sexo:</span>
          <span>{p.sexo === 'M' ? 'Femenino' : p.sexo === 'H' ? 'Masculino' : '—'}</span>
          {p.alergias && (
            <>
              <span className="font-medium">Alergias:</span>
              <span className="col-span-3">{p.alergias}</span>
            </>
          )}
        </section>
        <div className="flex-1 py-3">{children}</div>
        <footer className="mt-6 space-y-3">
          {pie}
          <div className="flex items-end justify-between gap-6">
            <p className="text-[11px] text-slate-600">
              {m.consultorio} · {m.direccion}
              {m.telefono && ` · Tel. ${m.telefono}`}
              {m.correo && ` · ${m.correo}`}
              <br />
              Emitida el {fechaHora(emitida)}
            </p>
            <div className="w-56 border-t border-slate-800 pt-1 text-center text-[11px]">
              Firma del médico
              <br />
              Dr(a). {m.nombre} {m.apellidos}
            </div>
          </div>
        </footer>
      </article>
    </main>
  )
}
