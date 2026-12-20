import Link from 'next/link'
import { redirect } from 'next/navigation'
import { obtenerContexto } from '@/lib/contexto'
import { Encabezado, Pagina } from '@/components/Encabezado'
import { DatosMedico } from '@/components/DatosMedico'
import { guardarMedico } from '@/app/perfil/acciones'
import { claseTarjeta } from '@/lib/estilos'
import { InstalarApp } from '@/components/InstalarApp'

export const dynamic = 'force-dynamic'

// Primera entrada: el médico da de alta su consultorio; la asistente espera la invitación
export default async function Bienvenida({ searchParams }: { searchParams: Promise<{ soy?: string; paso?: string }> }) {
  const ctx = await obtenerContexto()
  if (ctx.medico) redirect('/agenda')
  const { soy, paso } = await searchParams
  return (
    <>
      <Encabezado ctx={ctx} />
      <Pagina>
        <h1 className="text-2xl font-semibold">Bienvenido a ARGIL Consultorio</h1>
        {!soy && paso !== 'rol' ? (
          <section className={`${claseTarjeta} space-y-4`}>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-sky-800">Paso 1 de 2</p>
              <h2 className="text-lg font-semibold">Instálalo como app en tu celular, tableta o computadora</h2>
              <p className="text-sm text-slate-600">Así lo abres desde un ícono, como cualquier aplicación, sin buscar la página cada vez. Toma un minuto.</p>
            </div>
            <InstalarApp />
            <div className="flex flex-wrap items-center gap-3 border-t border-slate-100 pt-4">
              <Link href="/bienvenida?paso=rol" className="rounded-lg bg-sky-700 px-4 py-2 text-sm font-medium text-white hover:bg-sky-800">
                Continuar
              </Link>
              <Link href="/manual" target="_blank" className="text-sm text-sky-700 hover:underline">
                Ver el manual completo
              </Link>
            </div>
          </section>
        ) : soy === 'medico' ? (
          <section className={`${claseTarjeta} space-y-3`}>
            <h2 className="font-semibold">Datos de tu consultorio</h2>
            <p className="text-sm text-slate-600">Salen en el membrete de tus recetas y órdenes de estudio (NOM-004 y Ley General de Salud). Puedes cambiarlos después.</p>
            <DatosMedico m={null} accion={guardarMedico} boton="Crear mi consultorio" />
          </section>
        ) : soy === 'asistente' ? (
          <section className={`${claseTarjeta} space-y-3`}>
            <h2 className="font-semibold">Eres asistente</h2>
            <p className="text-sm text-slate-700">
              Pide a tu médico que entre a <strong>Mi consultorio → Equipo</strong> y agregue tu correo <strong>{ctx.correo}</strong>. En cuanto lo haga, presiona el botón y verás su agenda.
            </p>
            <Link href="/" className="inline-block rounded-lg bg-sky-700 px-4 py-2 text-sm font-medium text-white hover:bg-sky-800">
              Ya me agregó, revisar
            </Link>
          </section>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            <Link href="/bienvenida?soy=medico" className={`${claseTarjeta} block space-y-1 hover:border-sky-400`}>
              <p className="text-lg font-semibold text-sky-800">Soy médico</p>
              <p className="text-sm text-slate-600">Crea tu consultorio: agenda, expediente, recetas y órdenes. 30 días de prueba.</p>
            </Link>
            <Link href="/bienvenida?soy=asistente" className={`${claseTarjeta} block space-y-1 hover:border-sky-400`}>
              <p className="text-lg font-semibold text-sky-800">Soy asistente</p>
              <p className="text-sm text-slate-600">Llevo la agenda y recibo a los pacientes de un médico.</p>
            </Link>
          </div>
        )}
      </Pagina>
    </>
  )
}
