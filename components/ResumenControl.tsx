import Link from 'next/link'
import { Semaforo } from '@/components/Grafica'
import type { cargarSeguimiento } from '@/lib/seguimiento'
import { fecha } from '@/lib/formato'

// Resumen del control para tenerlo a la vista durante la consulta
export function ResumenControl({ s, paciente }: { s: Awaited<ReturnType<typeof cargarSeguimiento>>; paciente: string }) {
  const con = s.indicadores.filter((i) => i.ultimo && i.clave !== 'peso')
  const pendientes = s.prevencion.filter((x) => x.s === 'rojo')
  return (
    <section className="space-y-2" aria-label="Control del paciente">
      <h2 className="font-semibold">Control</h2>
      {con.length === 0 ? (
        <p className="text-sm text-slate-500">Sin signos ni resultados previos.</p>
      ) : (
        <ul className="space-y-1 text-sm">
          {con.map((i) => (
            <li key={i.clave} className="flex items-center justify-between gap-2">
              <span>{i.nombre}</span>
              <span className="flex items-center gap-2">
                <span className="text-xs text-slate-500">{fecha(i.ultimo!.fecha)}</span>
                <Semaforo s={i.s}>
                  {i.ultimo!.valor}
                  {i.ultimo!.valor2 !== undefined && `/${i.ultimo!.valor2}`}
                </Semaforo>
              </span>
            </li>
          ))}
        </ul>
      )}
      {'riesgo' in s.riesgo && (
        <p className="flex items-center justify-between text-sm">
          Riesgo CV 10 años <Semaforo s={s.riesgo.s}>{s.riesgo.riesgo}%</Semaforo>
        </p>
      )}
      {pendientes.length > 0 && (
        <p className="text-sm text-red-800">
          Pendientes: {pendientes.slice(0, 4).map((x) => x.regla.nombre.split(' (')[0]).join(', ')}
          {pendientes.length > 4 && ` y ${pendientes.length - 4} más`}
        </p>
      )}
      <p className="flex gap-3 text-sm">
        <Link href={`/pacientes/${paciente}/seguimiento`} className="text-sky-700 hover:underline">
          Control y prevención
        </Link>
        <Link href={`/pacientes/${paciente}/resultados`} className="text-sky-700 hover:underline">
          Resultados
        </Link>
      </p>
    </section>
  )
}
