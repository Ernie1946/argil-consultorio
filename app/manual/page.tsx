import type { Metadata } from 'next'
import Link from 'next/link'
import { InstalarApp } from '@/components/InstalarApp'
import { PLANES, DIAS_PRUEBA, pesos } from '@/lib/planes'

export const metadata: Metadata = {
  title: 'Manual de uso · ARGIL Consultorio',
  description: 'Cómo instalar ARGIL Consultorio como app en tu celular, tableta y computadora, y cómo usar la agenda, la consulta, la receta y el control de crónicos.',
  alternates: { canonical: '/manual' },
}

const SECCIONES: [string, string][] = [
  ['instalar', '1. Instálalo como app'],
  ['empezar', '2. Primeros pasos'],
  ['agenda', '3. Agenda'],
  ['consulta', '4. La consulta y el dictado'],
  ['receta', '5. Receta y órdenes'],
  ['control', '6. Control y prevención'],
  ['resultados', '7. Resultados al paciente'],
  ['asistente', '8. Tu asistente'],
  ['suscripcion', '9. Prueba y suscripción'],
  ['ayuda', '10. ¿Necesitas ayuda?'],
]

function Seccion({ id, titulo, children }: { id: string; titulo: string; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-6 space-y-3 rounded-xl bg-white p-5 shadow-sm sm:p-7">
      <h2 className="text-lg font-semibold text-slate-900">{titulo}</h2>
      {children}
    </section>
  )
}

// Manual de uso público: se ve antes de registrarse y desde «Ayuda»
export default function Manual() {
  return (
    <main className="min-h-screen bg-slate-100 px-4 py-8 text-sm leading-relaxed text-slate-700 [&_ol.num>li]:ml-5 [&_ol.num>li]:list-decimal [&_ul>li]:ml-5 [&_ul>li]:list-disc">
      <div className="mx-auto max-w-3xl space-y-5">
        <header className="space-y-2">
          <Link href="/" className="text-sm font-semibold text-sky-800">ARGIL Consultorio</Link>
          <h1 className="text-3xl font-bold text-slate-900">Manual de uso</h1>
          <p>Todo lo necesario para empezar en 10 minutos. Lo primero, y lo que más recomendamos: <strong>instálalo como app</strong> para abrirlo desde un ícono, sin buscar la página cada vez.</p>
          <nav aria-label="Contenido" className="flex flex-wrap gap-x-4 gap-y-1 pt-1">
            {SECCIONES.map(([id, t]) => (
              <a key={id} href={`#${id}`} className="text-sky-700 hover:underline">{t}</a>
            ))}
          </nav>
        </header>

        <Seccion id="instalar" titulo="1. Instálalo como app">
          <p>ARGIL Consultorio funciona en el navegador, pero instalado se abre como cualquier app: con su ícono, a pantalla completa y sin escribir la dirección. Elige tu equipo:</p>
          <InstalarApp />
        </Seccion>

        <Seccion id="empezar" titulo="2. Primeros pasos">
          <ol className="num space-y-1">
            <li><Link href="/registro" className="text-sky-700 underline">Crea tu cuenta</Link> con tu correo y una contraseña; confirma el correo que te llega.</li>
            <li>Entra y elige <strong>Soy médico</strong>. Captura tus datos: nombre, cédula profesional y de especialidad, consultorio y teléfono. Salen en el membrete de tus recetas.</li>
            <li>En <strong>Mi consultorio</strong> pon tu <strong>horario de consulta</strong> y la duración de cada cita, y sube tu <strong>logo</strong> si tienes.</li>
            <li>Si tienes asistente, agrégala en <strong>Mi consultorio → Equipo</strong> con su correo (ver la sección 8).</li>
            <li>Imprime el <strong>aviso de privacidad para tus pacientes</strong> desde Mi consultorio: ya trae tus datos.</li>
          </ol>
        </Seccion>

        <Seccion id="agenda" titulo="3. Agenda">
          <ul className="space-y-1">
            <li>Vista del <strong>día</strong> y de la <strong>semana</strong>; los huecos libres salen según tu horario. Haz clic en un hueco para agendar.</li>
            <li><strong>Cita rápida por teléfono</strong>: basta el nombre y el WhatsApp. Si el paciente ya existe, el sistema te avisa para no duplicarlo.</li>
            <li><strong>Confirmación por WhatsApp</strong>: el botón abre el mensaje con fecha, hora, dirección y un enlace personal. El paciente confirma o cancela desde su celular y la agenda se actualiza sola.</li>
            <li>Cada cita cambia de estado: agendada, confirmada, en sala de espera, atendida o no asistió.</li>
          </ul>
        </Seccion>

        <Seccion id="consulta" titulo="4. La consulta y el dictado">
          <ul className="space-y-1">
            <li>Desde la agenda, <strong>Atender</strong> abre la consulta: signos vitales y somatometría arriba, la nota abajo y el control del paciente a la derecha.</li>
            <li>La primera vez se elabora la <strong>historia clínica</strong>; después, <strong>notas de consulta</strong>. Los diagnósticos se buscan en CIE-10 al escribir.</li>
            <li><strong>Dictado por voz</strong>: en cada campo toca <strong>Dictar</strong>, habla y toca <strong>Detener</strong>. El texto se agrega al final de lo escrito para que lo revises. La primera vez el navegador pide permiso para usar el micrófono: acéptalo.</li>
            <li>La nota se guarda como borrador. Al <strong>firmarla</strong> queda sellada y ya no se puede modificar, como pide la NOM-004.</li>
          </ul>
        </Seccion>

        <Seccion id="receta" titulo="5. Receta y órdenes">
          <ul className="space-y-1">
            <li>Busca el medicamento por nombre en el Compendio Nacional; el sistema avisa si es controlado o de alto riesgo.</li>
            <li>Cada medicamento necesita su indicación: dosis, vía, frecuencia y duración.</li>
            <li>La receta sale con tu membrete, folio, fecha y los datos del paciente (incluida su fecha de nacimiento). Se imprime en un clic.</li>
            <li>La <strong>orden de estudios</strong> se arma marcando laboratorio, imagen o gabinete.</li>
            <li>Nada se borra: una receta anulada queda tachada y registrada.</li>
          </ul>
        </Seccion>

        <Seccion id="control" titulo="6. Control y prevención">
          <ul className="space-y-1">
            <li>En el perfil del paciente, <strong>Control y prevención</strong> muestra las gráficas de presión, peso, glucosa, HbA1c, lípidos y TFG con semáforo según la meta.</li>
            <li>Se llena solo con los signos de cada consulta y los resultados de laboratorio que captures.</li>
            <li>Calcula el riesgo cardiovascular y marca tamizajes y vacunas pendientes según edad, sexo y padecimientos. Son un apoyo: la decisión es siempre del médico.</li>
          </ul>
        </Seccion>

        <Seccion id="resultados" titulo="7. Resultados al paciente">
          <ul className="space-y-1">
            <li>En <strong>Resultados</strong> sube el PDF o la foto del laboratorio y captura los valores clave.</li>
            <li><strong>Compartir</strong> genera un enlace personal para mandarlo por WhatsApp con tu comentario. El paciente no necesita cuenta.</li>
            <li>El enlace vence solo; puedes revocarlo y ver si ya lo abrió.</li>
          </ul>
        </Seccion>

        <Seccion id="asistente" titulo="8. Tu asistente">
          <ol className="num space-y-1">
            <li>En <strong>Mi consultorio → Equipo</strong> escribe el correo de tu asistente.</li>
            <li>Ella crea su cuenta en <Link href="/registro" className="text-sky-700 underline">consultorio.argil.org/registro</Link> con ese mismo correo y elige <strong>Soy asistente</strong>.</li>
            <li>Ve tu agenda: agenda citas, confirma, registra la llegada y los signos vitales. <strong>No ve</strong> notas, diagnósticos ni recetas. No tiene costo extra.</li>
            <li>Que también lo instale como app en su equipo (sección 1).</li>
          </ol>
        </Seccion>

        <Seccion id="suscripcion" titulo="9. Prueba y suscripción">
          <ul className="space-y-1">
            <li>Los primeros {DIAS_PRUEBA} días son gratis, con todas las funciones y sin tarjeta.</li>
            <li>Después: {pesos(PLANES.mensual.precio)} al mes o {pesos(PLANES.anual.precio)} al año, IVA incluido, sin límite de pacientes. La asistente y el dictado van incluidos.</li>
            <li>Suscríbete en <strong>Mi consultorio → Suscripción</strong>; ahí mismo cambias tarjeta o cancelas.</li>
            <li>Si la suscripción termina, puedes seguir consultando tus expedientes; lo que se detiene es crear pacientes, citas y notas nuevas.</li>
          </ul>
        </Seccion>

        <Seccion id="ayuda" titulo="10. ¿Necesitas ayuda?">
          <p>
            Escríbenos por WhatsApp al{' '}
            <a href="https://wa.me/526144882231" className="font-medium text-sky-700 underline">614 488 2231</a>. Te ayudamos a dar de alta tu consultorio.
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            <Link href="/registro" className="rounded-lg bg-sky-700 px-4 py-2 font-medium text-white hover:bg-sky-800">Crear mi cuenta</Link>
            <Link href="/presentacion" className="rounded-lg border border-slate-300 bg-white px-4 py-2 font-medium hover:bg-slate-50">Ver la presentación</Link>
          </div>
        </Seccion>
      </div>
    </main>
  )
}
