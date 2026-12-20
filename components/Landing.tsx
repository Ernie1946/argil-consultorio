import Link from 'next/link'
import { PLANES, DIAS_PRUEBA, pesos } from '@/lib/planes'
import { LEGAL } from '@/lib/legal'

const FUNCIONES: { titulo: string; texto: string }[] = [
  { titulo: 'Agenda que confirma sola', texto: 'Vista del día y de la semana, cita rápida por teléfono y recordatorio por WhatsApp con enlace para que el paciente confirme o cancele.' },
  { titulo: 'Expediente conforme a la NOM-004', texto: 'Historia clínica y notas con diagnósticos CIE-10, firmadas con sello que impide modificarlas. Bitácora de cada acceso.' },
  { titulo: 'Receta con el Cuadro Básico', texto: '1,983 medicamentos del Compendio Nacional; avisa controlados y de alto riesgo. Receta y orden de estudios con tu membrete y folio.' },
  { titulo: 'Resultados al paciente, seguros', texto: 'Sube el PDF o la foto del laboratorio y compártelo por WhatsApp con un enlace personal que vence y puedes revocar.' },
  { titulo: 'Control de crónicos', texto: 'Gráficas de presión, glucosa, HbA1c, LDL y peso con semáforo de metas; TFG por CKD-EPI y riesgo cardiovascular Framingham.' },
  { titulo: 'Dictado por voz, incluido', texto: 'Dicta el padecimiento, la exploración y el plan desde el micrófono de tu computadora o celular; revisas el texto antes de firmar. Sin costo extra.' },
  { titulo: 'Prevención con semáforo', texto: 'Tamizajes y vacunas del adulto según edad, sexo y padecimientos (Cartilla Nacional de Salud y NOM). Ves qué falta en cada consulta.' },
]

// Página de presentación para quien no ha iniciado sesión
export function Landing() {
  return (
    <div className="min-h-screen bg-white text-slate-900">
      <header className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-4">
        <span className="text-lg font-semibold text-sky-800">ARGIL Consultorio</span>
        <nav className="ml-auto flex items-center gap-2 text-sm">
          <Link href="/presentacion" className="hidden px-2 py-1 text-slate-600 hover:text-slate-900 sm:inline">
            Presentación
          </Link>
          <Link href="/manual" className="hidden px-2 py-1 text-slate-600 hover:text-slate-900 sm:inline">
            Manual
          </Link>
          <a href="#precios" className="hidden px-2 py-1 text-slate-600 hover:text-slate-900 sm:inline">
            Precios
          </a>
          <Link href="/login" className="rounded-md px-3 py-1.5 text-slate-700 hover:bg-slate-100">
            Entrar
          </Link>
          <Link href="/registro" className="rounded-md bg-sky-700 px-3 py-1.5 font-medium text-white hover:bg-sky-800">
            Prueba gratis
          </Link>
        </nav>
      </header>

      <section className="bg-gradient-to-b from-sky-50 to-white">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:py-24">
          <p className="text-sm font-semibold uppercase tracking-wide text-sky-800">Expediente clínico y agenda para tu consultorio</p>
          <h1 className="mt-3 max-w-3xl text-4xl font-bold leading-tight sm:text-5xl">Menos papeleo, más medicina. Y pacientes mejor controlados.</h1>
          <p className="mt-4 max-w-2xl text-lg text-slate-600">
            Agenda con confirmación por WhatsApp, expediente conforme a la NOM-004, recetas con el Cuadro Básico y el seguimiento de tus pacientes crónicos en un solo lugar. Desde
            cualquier navegador, sin instalar nada.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/registro" className="rounded-lg bg-sky-700 px-6 py-3 font-medium text-white hover:bg-sky-800">
              Probar {DIAS_PRUEBA} días gratis
            </Link>
            <Link href="/presentacion" className="rounded-lg border border-slate-300 px-6 py-3 font-medium hover:bg-slate-50">
              Ver la presentación
            </Link>
          </div>
          <p className="mt-3 text-sm text-slate-500">Sin tarjeta para empezar · Sin límite de pacientes · Hecho en México por un médico</p>
        </div>
      </section>

      <section id="funciones" className="mx-auto max-w-6xl px-4 py-16">
        <h2 className="text-2xl font-bold">Todo lo que usas en la consulta</h2>
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {FUNCIONES.map((f) => (
            <article key={f.titulo} className="rounded-xl border border-slate-200 p-5">
              <h3 className="font-semibold text-sky-900">{f.titulo}</h3>
              <p className="mt-2 text-sm text-slate-600">{f.texto}</p>
            </article>
          ))}
        </div>
        <p className="mt-6 text-sm text-slate-600">
          Además: asistente con acceso solo a la agenda (no ve lo clínico), detección de pacientes duplicados, indicadores del consultorio y modelo de aviso de privacidad para tus
          pacientes.
        </p>
      </section>

      <section id="precios" className="bg-slate-50">
        <div className="mx-auto max-w-6xl px-4 py-16">
          <h2 className="text-2xl font-bold">Un precio claro</h2>
          <p className="mt-2 text-slate-600">
            {DIAS_PRUEBA} días gratis con todas las funciones. Después eliges tu plan. IVA incluido.
          </p>
          <div className="mt-8 grid max-w-3xl gap-6 sm:grid-cols-2">
            {(Object.keys(PLANES) as (keyof typeof PLANES)[]).map((k) => (
              <div key={k} className={`rounded-xl border bg-white p-6 ${k === 'anual' ? 'border-sky-500 ring-1 ring-sky-500' : 'border-slate-200'}`}>
                <p className="text-sm font-semibold uppercase tracking-wide text-sky-800">{PLANES[k].nombre}</p>
                <p className="mt-2">
                  <span className="text-4xl font-bold">{pesos(PLANES[k].precio)}</span> <span className="text-slate-600">al {PLANES[k].periodo}</span>
                </p>
                <p className="mt-2 text-sm text-slate-600">{PLANES[k].nota}</p>
              </div>
            ))}
          </div>
          <Link href="/registro" className="mt-8 inline-block rounded-lg bg-sky-700 px-6 py-3 font-medium text-white hover:bg-sky-800">
            Empezar mi prueba gratis
          </Link>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16">
        <h2 className="text-2xl font-bold">Preguntas frecuentes</h2>
        <dl className="mt-6 grid gap-6 sm:grid-cols-2">
          {[
            ['¿Mis datos están seguros?', 'La información viaja cifrada, cada consultorio está aislado de los demás por reglas en la base de datos, y cada acceso queda en una bitácora. Los archivos de resultados son privados.'],
            ['¿Qué pasa si dejo de pagar?', 'Tus datos siguen siendo tuyos: puedes entrar a consultarlos e imprimirlos; solo se bloquea capturar información nueva. También puedes pedir una copia.'],
            ['¿Mi asistente puede usarlo?', 'Sí, sin costo extra. Ve y maneja la agenda, registra pacientes y signos vitales, pero no ve notas, diagnósticos ni recetas.'],
            ['¿Necesito instalar algo?', 'No. Funciona en el navegador de tu computadora, tableta o celular.'],
          ].map(([p, r]) => (
            <div key={p}>
              <dt className="font-semibold">{p}</dt>
              <dd className="mt-1 text-sm text-slate-600">{r}</dd>
            </div>
          ))}
        </dl>
      </section>

      <footer className="border-t border-slate-200">
        <div className="mx-auto flex max-w-6xl flex-wrap gap-4 px-4 py-6 text-sm text-slate-500">
          <span>© 2026 ARGIL Consultorio</span>
          <Link href="/privacidad" className="hover:text-slate-800">
            Aviso de privacidad
          </Link>
          <Link href="/terminos" className="hover:text-slate-800">
            Términos de uso
          </Link>
          <a href={`mailto:${LEGAL.correo}`} className="hover:text-slate-800">
            Contacto
          </a>
        </div>
      </footer>
    </div>
  )
}
