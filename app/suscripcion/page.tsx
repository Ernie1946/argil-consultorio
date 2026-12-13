import Link from 'next/link'
import { exigirMedico } from '@/lib/contexto'
import { Encabezado, Pagina } from '@/components/Encabezado'
import { pagar, administrar } from './acciones'
import { PLANES, pesos } from '@/lib/planes'
import { ahora, fecha } from '@/lib/formato'
import { claseTarjeta } from '@/lib/estilos'

export const dynamic = 'force-dynamic'

const ESTADO: Record<string, string> = {
  active: 'Activa',
  trialing: 'Activa (el primer cobro será al terminar tu prueba)',
  past_due: 'Pago pendiente: Stripe está reintentando el cobro',
  canceled: 'Cancelada',
  unpaid: 'Sin pagar',
  incomplete: 'Pago incompleto',
  incomplete_expired: 'Pago no completado',
  sin_suscripcion: 'Sin suscripción',
}

export default async function SuscripcionPage({ searchParams }: { searchParams: Promise<{ listo?: string; error?: string }> }) {
  const ctx = await exigirMedico()
  const { listo, error } = await searchParams
  const s = ctx.suscripcion
  const vigente = !!s && ['active', 'trialing', 'past_due'].includes(s.estado)
  const diasPrueba = Math.ceil((new Date(`${ctx.medico.prueba_hasta}T23:59:59-06:00`).getTime() - ahora()) / 86400000)

  return (
    <>
      <Encabezado ctx={ctx} activo="suscripcion" />
      <Pagina>
        <h1 className="text-2xl font-semibold">Suscripción</h1>
        {listo && (
          <p role="status" className="rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-2 text-sm text-emerald-900">
            ¡Gracias! Stripe confirmó tu pago. Si el estado no cambia en unos segundos, recarga la página.
          </p>
        )}
        {error && (
          <p role="alert" className="rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800">
            {error}
          </p>
        )}

        <section className={`${claseTarjeta} space-y-2`}>
          <h2 className="font-semibold">Estado</h2>
          {vigente ? (
            <>
              <p className="text-sm" data-estado={s!.estado}>
                <span className="font-medium">{ESTADO[s!.estado] ?? s!.estado}</span>
                {s!.plan && ` · plan ${PLANES[s!.plan].nombre.toLowerCase()} (${pesos(PLANES[s!.plan].precio)} al ${PLANES[s!.plan].periodo})`}
              </p>
              {s!.periodo_fin && (
                <p className="text-sm text-slate-600">
                  {s!.cancelar_al_final ? `Se cancelará el ${fecha(s!.periodo_fin)}; hasta entonces puedes usarlo normalmente.` : `Siguiente cobro: ${fecha(s!.periodo_fin)}.`}
                </p>
              )}
              <form action={administrar}>
                <button className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium hover:bg-slate-50">Administrar pago, recibos o cancelar</button>
              </form>
            </>
          ) : (
            <p className="text-sm" data-estado={s?.estado ?? 'sin_suscripcion'}>
              {diasPrueba > 0
                ? `Estás en tu periodo de prueba gratuito: te quedan ${diasPrueba} ${diasPrueba === 1 ? 'día' : 'días'} (hasta el ${fecha(ctx.medico.prueba_hasta)}). Si te suscribes ahora, el primer cobro será al terminar la prueba.`
                : `Tu periodo de prueba terminó el ${fecha(ctx.medico.prueba_hasta)}. Tus datos siguen aquí: puedes consultarlos e imprimirlos; para capturar, elige un plan.`}
              {s && s.estado !== 'sin_suscripcion' && ` Estado anterior: ${ESTADO[s.estado] ?? s.estado}.`}
            </p>
          )}
        </section>

        {!vigente && (
          <div className="grid gap-4 sm:grid-cols-2">
            {(Object.keys(PLANES) as (keyof typeof PLANES)[]).map((k) => (
              <form key={k} action={pagar} className={`${claseTarjeta} space-y-3 ${k === 'anual' ? 'border-sky-400 ring-1 ring-sky-400' : ''}`}>
                <input type="hidden" name="plan" value={k} />
                <p className="text-sm font-semibold uppercase tracking-wide text-sky-800">{PLANES[k].nombre}</p>
                <p>
                  <span className="text-3xl font-bold">{pesos(PLANES[k].precio)}</span> <span className="text-slate-600">al {PLANES[k].periodo}</span>
                </p>
                <p className="text-sm text-slate-600">{PLANES[k].nota} · IVA incluido · sin límite de pacientes</p>
                <button className="w-full rounded-lg bg-sky-700 py-2 font-medium text-white hover:bg-sky-800">Suscribirme {k === 'anual' ? 'al plan anual' : 'al plan mensual'}</button>
              </form>
            ))}
          </div>
        )}
        <p className="text-xs text-slate-500">
          El pago se hace en Stripe, con tarjeta de crédito o débito; ARGIL nunca ve ni guarda los datos de tu tarjeta. Desde «Administrar pago» cambias la tarjeta, descargas tus recibos o cancelas.
          Consulta los <Link href="/terminos" className="underline">términos</Link> y el <Link href="/privacidad" className="underline">aviso de privacidad</Link>.
        </p>
      </Pagina>
    </>
  )
}
