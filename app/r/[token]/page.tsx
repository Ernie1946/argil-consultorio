import type { Metadata } from 'next'
import { crearClienteServidor } from '@/lib/supabase/server'
import { ANALITO, ordenarValores } from '@/lib/clinica'
import { fecha, fechaHora } from '@/lib/formato'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Mis resultados', robots: { index: false, follow: false }, referrer: 'no-referrer' }

type Vista = {
  estado: 'vigente' | 'vencido'
  expira_en?: string
  paciente?: string
  medico: { nombre: string; especialidad?: string; cedula?: string; consultorio?: string; direccion?: string; telefono?: string | null }
  resultados?: { id: string; fecha: string; estudio: string; valores: Record<string, number>; interpretacion: string | null; archivo_nombre: string | null; archivo_tipo: string | null; url: string | null }[]
}

// Página que abre el paciente con su enlace personal (sin cuenta)
export default async function MisResultados({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  const supabase = await crearClienteServidor()
  const { data } = await supabase.rpc('ver_enlace', { p_token: token })
  const v = data as Vista | null

  return (
    <main className="min-h-screen bg-slate-100 px-4 py-8">
      <div className="mx-auto max-w-2xl space-y-4">
        {!v ? (
          <section className="rounded-xl bg-white p-6 text-center shadow-sm">
            <h1 className="text-lg font-semibold">Enlace no válido</h1>
            <p className="mt-2 text-sm text-slate-600">Revisa que lo hayas copiado completo o pide uno nuevo a tu médico.</p>
          </section>
        ) : v.estado === 'vencido' ? (
          <section className="rounded-xl bg-white p-6 text-center shadow-sm">
            <h1 className="text-lg font-semibold">Este enlace ya venció</h1>
            <p className="mt-2 text-sm text-slate-600">
              Pide uno nuevo a Dr(a). {v.medico.nombre}
              {v.medico.telefono && ` al ${v.medico.telefono}`}.
            </p>
          </section>
        ) : (
          <>
            <header className="rounded-xl bg-white p-5 shadow-sm">
              <p className="text-sm text-slate-500">Resultados de</p>
              <h1 className="text-2xl font-semibold">{v.paciente}</h1>
              <p className="mt-2 text-sm text-slate-700">
                Dr(a). {v.medico.nombre} · {v.medico.especialidad} · Céd. Prof. {v.medico.cedula}
                <br />
                {v.medico.consultorio} · {v.medico.direccion}
                {v.medico.telefono && ` · Tel. ${v.medico.telefono}`}
              </p>
            </header>
            {v.resultados!.map((r) => (
              <article key={r.id} className="space-y-2 rounded-xl bg-white p-5 shadow-sm">
                <p className="text-sm text-slate-500">{fecha(r.fecha)}</p>
                <h2 className="text-lg font-semibold">{r.estudio}</h2>
                {Object.keys(r.valores).length > 0 && (
                  <table className="w-full text-sm">
                    <tbody>
                      {ordenarValores(r.valores).map(([k, x]) => (
                        <tr key={k} className="border-t border-slate-100">
                          <td className="py-1 text-slate-600">{ANALITO[k]?.nombre ?? k}</td>
                          <td className="py-1 text-right font-medium">
                            {x} <span className="font-normal text-slate-500">{ANALITO[k]?.unidad}</span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
                {r.interpretacion && (
                  <p className="rounded-lg bg-sky-50 p-3 text-sm text-sky-950">
                    <span className="font-semibold">Comentario de su médico: </span>
                    {r.interpretacion}
                  </p>
                )}
                {r.url && (
                  <a href={r.url} target="_blank" rel="noopener noreferrer" className="inline-block rounded-lg bg-sky-700 px-4 py-2 text-sm font-medium text-white hover:bg-sky-800">
                    Ver {r.archivo_tipo === 'application/pdf' ? 'el PDF' : 'la imagen'} del laboratorio
                  </a>
                )}
              </article>
            ))}
            <p className="text-center text-xs text-slate-500">
              Enlace personal (válido hasta el {fechaHora(v.expira_en!)}). No lo compartas. Cualquier duda, coméntela con su médico: estos resultados no sustituyen la consulta.
            </p>
          </>
        )}
        <p className="text-center text-xs text-slate-400">ARGIL Consultorio</p>
      </div>
    </main>
  )
}
