import Link from 'next/link'
import { exigirMedico } from '@/lib/contexto'
import { crearClienteServidor } from '@/lib/supabase/server'
import { Encabezado, Pagina } from '@/components/Encabezado'
import { DatosMedico } from '@/components/DatosMedico'
import { FormAccion } from '@/components/FormAccion'
import { guardarMedico, guardarHorario, subirLogo, quitarLogo, agregarEquipo, cambiarEquipo } from './acciones'
import { urlLogo } from '@/lib/logo'
import { claseCampo, claseEtiqueta, claseTarjeta } from '@/lib/estilos'
import { DIAS } from '@/lib/consultorio'
import { fecha } from '@/lib/formato'

export const dynamic = 'force-dynamic'

export default async function Perfil({ searchParams }: { searchParams: Promise<{ nuevo?: string }> }) {
  const ctx = await exigirMedico()
  const m = ctx.medico
  const { nuevo } = await searchParams
  const supabase = await crearClienteServidor()
  const { data: equipo } = await supabase.from('equipo').select('id, nombre, correo, activo, usuario_id').eq('medico_id', m.id).order('nombre')
  const logo = await urlLogo(m.logo_path)

  return (
    <>
      <Encabezado ctx={ctx} activo="perfil" />
      <Pagina>
        <h1 className="text-2xl font-semibold">Mi consultorio</h1>
        {nuevo && (
          <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-900">
            ¡Consultorio creado! Revisa tu horario de consulta y, si quieres, sube tu logo. Luego ve a la <a href="/agenda" className="font-medium underline">Agenda</a>.
          </p>
        )}

        <section className={`${claseTarjeta} space-y-3`}>
          <h2 className="font-semibold">Datos del médico y del consultorio</h2>
          <DatosMedico m={m} accion={guardarMedico} boton="Guardar datos" />
        </section>

        <section className={`${claseTarjeta} space-y-3`}>
          <h2 className="font-semibold">Horario de consulta</h2>
          <p className="text-sm text-slate-600">Por día, uno o varios tramos separados por coma, por ejemplo <code>09:00-14:00,16:00-19:00</code>. Deja vacío el día que no das consulta.</p>
          <FormAccion accion={guardarHorario} boton="Guardar horario" className="space-y-2">
            <label className={`${claseEtiqueta} max-w-xs`}>
              Duración de cada cita (minutos)
              <input name="duracion_min" type="number" min={10} max={180} step={5} defaultValue={m.duracion_min} className={claseCampo} />
            </label>
            <div className="grid gap-2 sm:grid-cols-2">
              {DIAS.slice(1).map((d, i) => (
                <label key={d} className={claseEtiqueta}>
                  {d}
                  <input name={`dia${i + 1}`} defaultValue={m.horario[String(i + 1)] ?? ''} placeholder="Sin consulta" className={claseCampo} />
                </label>
              ))}
            </div>
          </FormAccion>
        </section>

        <section className={`${claseTarjeta} space-y-3`}>
          <h2 className="font-semibold">Logo</h2>
          {logo ? (
            <div className="flex items-center gap-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={logo} alt="Logo del consultorio" className="h-16 w-auto rounded border border-slate-200" />
              <form action={quitarLogo}>
                <button className="text-sm text-red-700 hover:underline">Quitar logo</button>
              </form>
            </div>
          ) : (
            <p className="text-sm text-slate-500">Sin logo: la receta sale solo con tu nombre.</p>
          )}
          <FormAccion accion={subirLogo} boton="Subir logo" variante="secundario" className="flex flex-wrap items-end gap-2">
            <label className={claseEtiqueta}>
              Imagen PNG, JPG o WEBP (máx. 1 MB)
              <input name="logo" type="file" accept="image/png,image/jpeg,image/webp" className="mt-1 block text-sm" />
            </label>
          </FormAccion>
        </section>

        <section className={`${claseTarjeta} space-y-3`}>
          <h2 className="font-semibold">Equipo (asistentes)</h2>
          <p className="text-sm text-slate-600">
            Tu asistente ve y maneja la agenda, registra pacientes, su llegada y sus signos vitales. <strong>No ve notas, diagnósticos ni recetas.</strong>
          </p>
          {(equipo ?? []).length > 0 && (
            <ul className="divide-y divide-slate-100 text-sm">
              {(equipo ?? []).map((e) => (
                <li key={e.id} className="flex flex-wrap items-center gap-2 py-2">
                  <span className={e.activo ? '' : 'text-slate-400 line-through'}>
                    {e.nombre} · {e.correo}
                  </span>
                  <span className="text-xs text-slate-500">{e.usuario_id ? 'cuenta activa' : 'aún no crea su cuenta'}</span>
                  <form action={cambiarEquipo} className="ml-auto">
                    <input type="hidden" name="id" value={e.id} />
                    <input type="hidden" name="activo" value={e.activo ? '0' : '1'} />
                    <button className="text-sm text-sky-700 hover:underline">{e.activo ? 'Quitar acceso' : 'Devolver acceso'}</button>
                  </form>
                </li>
              ))}
            </ul>
          )}
          <FormAccion accion={agregarEquipo} boton="Agregar asistente" variante="secundario" className="grid gap-2 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
            <label className={claseEtiqueta}>
              Nombre
              <input name="nombre" className={claseCampo} />
            </label>
            <label className={claseEtiqueta}>
              Correo con el que creará su cuenta
              <input name="correo" type="email" className={claseCampo} />
            </label>
          </FormAccion>
        </section>

        <section className={`${claseTarjeta} flex flex-wrap items-center gap-3`}>
          <div className="mr-auto">
            <h2 className="font-semibold">Aviso de privacidad para tus pacientes</h2>
            <p className="text-sm text-slate-600">Tú eres el responsable de los datos de tus pacientes. Imprime este modelo con tus datos para firma y para la recepción.</p>
          </div>
          <Link href="/aviso-pacientes" className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium hover:bg-slate-50">
            Ver e imprimir
          </Link>
        </section>

        <section className={`${claseTarjeta} flex flex-wrap items-center gap-3`}>
          <div className="mr-auto">
            <h2 className="font-semibold">Suscripción</h2>
            <p className="text-sm text-slate-600">Periodo de prueba hasta el {fecha(m.prueba_hasta)}.</p>
          </div>
          <Link href="/suscripcion" className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium hover:bg-slate-50">
            Ver suscripción
          </Link>
        </section>
      </Pagina>
    </>
  )
}
