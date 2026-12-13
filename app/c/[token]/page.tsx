import type { Metadata } from 'next'
import { crearClienteServidor } from '@/lib/supabase/server'
import { fechaLarga, fechaLocalDe, horaLocal } from '@/lib/formato'
import { responder } from './acciones'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Mi cita', robots: { index: false, follow: false }, referrer: 'no-referrer' }

type Vista = {
  inicio: string
  estado: string
  pasada: boolean
  respuesta: 'confirma' | 'cancela' | null
  paciente: string
  medico: { nombre: string; especialidad: string; consultorio: string; direccion: string; telefono: string | null }
}

// Página que abre el paciente desde WhatsApp para confirmar o cancelar
export default async function MiCita({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  const supabase = await crearClienteServidor()
  const { data } = await supabase.rpc('ver_cita_paciente', { p_token: token })
  const v = data as Vista | null
  const accion = responder.bind(null, token)
  const abierta = v && !v.pasada && ['agendada', 'confirmada'].includes(v.estado)

  return (
    <main className="min-h-screen bg-slate-100 px-4 py-8">
      <div className="mx-auto max-w-md space-y-4">
        {!v ? (
          <section className="rounded-xl bg-white p-6 text-center shadow-sm">
            <h1 className="text-lg font-semibold">Enlace no válido</h1>
            <p className="mt-2 text-sm text-slate-600">Puede que ya se haya enviado uno más reciente. Revisa el último mensaje del consultorio.</p>
          </section>
        ) : (
          <section className="space-y-4 rounded-xl bg-white p-6 shadow-sm">
            <p className="text-sm text-slate-500">Hola, {v.paciente}. Su cita:</p>
            <div>
              <p className="text-xl font-semibold first-letter:uppercase">{fechaLarga(fechaLocalDe(v.inicio))}</p>
              <p className="text-3xl font-bold text-sky-800">{horaLocal(v.inicio)} h</p>
            </div>
            <p className="text-sm text-slate-700">
              Dr(a). {v.medico.nombre} · {v.medico.especialidad}
              <br />
              {v.medico.consultorio}
              <br />
              {v.medico.direccion}
              {v.medico.telefono && (
                <>
                  <br />
                  Tel. {v.medico.telefono}
                </>
              )}
            </p>
            {v.estado === 'confirmada' && (
              <p role="status" className="rounded-lg bg-emerald-50 p-3 text-sm font-medium text-emerald-900">
                ✓ Su cita está confirmada. ¡Lo esperamos!
              </p>
            )}
            {v.estado === 'cancelada' && (
              <p role="status" className="rounded-lg bg-slate-100 p-3 text-sm text-slate-700">
                Su cita está cancelada. {v.medico.telefono ? `Para agendar otra llame al ${v.medico.telefono}.` : 'Para agendar otra comuníquese al consultorio.'}
              </p>
            )}
            {v.pasada && !['cancelada'].includes(v.estado) && <p className="rounded-lg bg-slate-100 p-3 text-sm text-slate-700">Esta cita ya pasó.</p>}
            {abierta && (
              <form action={accion} className="grid gap-2">
                {v.estado !== 'confirmada' && (
                  <button name="respuesta" value="confirma" className="rounded-lg bg-emerald-700 py-3 font-medium text-white hover:bg-emerald-800">
                    Confirmo mi asistencia
                  </button>
                )}
                <button name="respuesta" value="cancela" className="rounded-lg border border-red-300 py-3 font-medium text-red-700 hover:bg-red-50">
                  No podré asistir: cancelar la cita
                </button>
              </form>
            )}
          </section>
        )}
        <p className="text-center text-xs text-slate-400">ARGIL Consultorio</p>
      </div>
    </main>
  )
}
