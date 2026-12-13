import Link from 'next/link'
import type { Cita } from '@/lib/consultorio'

export type Fila = Cita & { paciente: { id: string; nombre: string; apellidos: string; sexo: 'H' | 'M' | null; expediente: string; fecha_nacimiento: string | null; telefono: string | null } }

// Cambio entre vista del día y de la semana
export function Vistas({ dia, activa }: { dia: string; activa: 'dia' | 'semana' }) {
  const c = (a: boolean) => `px-3 py-1.5 text-sm ${a ? 'bg-sky-700 text-white' : 'bg-white hover:bg-slate-50'}`
  return (
    <div className="flex overflow-hidden rounded-md border border-slate-300" role="group" aria-label="Vista de la agenda">
      <Link href={`/agenda?fecha=${dia}`} className={c(activa === 'dia')} aria-current={activa === 'dia' ? 'page' : undefined}>
        Día
      </Link>
      <Link href={`/agenda?fecha=${dia}&vista=semana`} className={c(activa === 'semana')} aria-current={activa === 'semana' ? 'page' : undefined}>
        Semana
      </Link>
    </div>
  )
}
