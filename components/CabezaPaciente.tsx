import Link from 'next/link'
import { faltanDatos, textoSexo, type Paciente } from '@/lib/consultorio'
import { edad, fecha } from '@/lib/formato'

// Nombre, datos clave, alergias y pestañas del expediente del paciente
export function CabezaPaciente({ p, activa, esMedico }: { p: Paciente; activa: 'expediente' | 'resultados' | 'seguimiento'; esMedico: boolean }) {
  const años = edad(p.fecha_nacimiento)
  const tab = (id: typeof activa, href: string, texto: string) => (
    <Link href={href} aria-current={activa === id ? 'page' : undefined} className={`-mb-px border-b-2 px-3 py-2 text-sm font-medium ${activa === id ? 'border-sky-700 text-sky-800' : 'border-transparent text-slate-600 hover:text-slate-900'}`}>
      {texto}
    </Link>
  )
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-baseline gap-x-3">
        <h1 className="text-2xl font-semibold">
          {p.nombre} {p.apellidos}
        </h1>
        <span className="text-sm text-slate-500">
          {p.expediente} · {textoSexo(p.sexo)}
          {años !== null && ` · ${años} años (${fecha(p.fecha_nacimiento)})`}
          {p.tipo_sangre && ` · ${p.tipo_sangre}`}
        </span>
        <Link href={`/agenda/nueva?paciente=${p.id}`} className="ml-auto rounded-md bg-sky-700 px-3 py-1.5 text-sm font-medium text-white hover:bg-sky-800">
          Agendar cita
        </Link>
      </div>
      <p className={`rounded-lg px-3 py-2 text-sm ${p.alergias && !/negad/i.test(p.alergias) ? 'bg-red-50 font-medium text-red-800' : 'bg-slate-50 text-slate-600'}`}>
        Alergias: {p.alergias || 'no registradas'}
      </p>
      {p.fusionado_con && (
        <p className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900">
          Este expediente se fusionó con otro y ya no se usa.{' '}
          <Link href={`/pacientes/${p.fusionado_con}`} className="font-medium underline">
            Ir al expediente vigente
          </Link>
        </p>
      )}
      {!p.fusionado_con && faltanDatos(p).length > 0 && (
        <p className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900" data-incompleto>
          Datos incompletos: faltan {faltanDatos(p).join(' y ')}. Complétalos en «Datos del paciente»; se necesitan para firmar la nota y hacer la receta.
        </p>
      )}
      {esMedico && (
        <nav className="flex gap-1 border-b border-slate-200" aria-label="Secciones del paciente">
          {tab('expediente', `/pacientes/${p.id}`, 'Expediente')}
          {tab('resultados', `/pacientes/${p.id}/resultados`, 'Resultados')}
          {tab('seguimiento', `/pacientes/${p.id}/seguimiento`, 'Control y prevención')}
        </nav>
      )}
    </div>
  )
}
