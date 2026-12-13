import Link from 'next/link'
import { exigirMedico } from '@/lib/contexto'
import { BotonImprimir } from '@/components/BotonImprimir'
import { LEGAL } from '@/lib/legal'

export const dynamic = 'force-dynamic'

// Modelo de aviso de privacidad del médico para sus pacientes, con sus datos, listo para imprimir
export default async function AvisoPacientes() {
  const { medico: m } = await exigirMedico()
  const nombre = `Dr(a). ${m.nombre} ${m.apellidos}`
  const contacto = [m.telefono && `tel. ${m.telefono}`, m.correo].filter(Boolean).join(' o ') || 'el consultorio'
  return (
    <main className="min-h-screen bg-slate-200 py-6 print:bg-white print:py-0">
      <div className="no-imprimir mx-auto mb-3 flex max-w-[8.5in] items-center gap-3 px-2">
        <Link href="/perfil" className="text-sm text-sky-700 hover:underline">
          ← Mi consultorio
        </Link>
        <span className="text-xs text-slate-600">Modelo orientativo: revísalo y ajústalo a tu práctica.</span>
        <div className="ml-auto">
          <BotonImprimir />
        </div>
      </div>
      <article className="mx-auto max-w-[8.5in] space-y-3 bg-white p-[0.6in] text-[12.5px] leading-snug text-slate-900 shadow print:max-w-none print:p-0 print:shadow-none [&_h2]:mt-3 [&_h2]:font-bold [&_li]:ml-5 [&_li]:list-disc">
        <h1 className="text-center text-lg font-bold">Aviso de privacidad integral para pacientes</h1>
        <h2>Responsable</h2>
        <p>
          {nombre}, {m.especialidad}, cédula profesional {m.cedula}, con domicilio en {m.consultorio}, {m.direccion}, es responsable del tratamiento de sus datos personales.
          Contacto: {contacto}.
        </p>
        <h2>Datos que tratamos</h2>
        <ul>
          <li>Identificación y contacto: nombre, fecha de nacimiento, sexo, CURP, teléfono, correo y domicilio.</li>
          <li>
            <strong>Datos personales sensibles</strong>: estado de salud presente y pasado, antecedentes, diagnósticos, tratamientos, resultados de estudios, signos vitales, alergias y
            demás información del expediente clínico.
          </li>
          <li>Si usted lo autoriza, datos de un familiar o persona de contacto.</li>
        </ul>
        <h2>Finalidades</h2>
        <p>Necesarias: brindarle atención médica; integrar y conservar su expediente clínico conforme a la NOM-004-SSA3-2012; emitir recetas, órdenes de estudio y constancias; agendar y recordarle sus citas (incluido WhatsApp); compartirle sus resultados mediante enlace personal; cobrar y facturar.</p>
        <p>Adicionales (puede negarse sin afectar su atención): enviarle información de prevención y campañas de salud. Para negarse, indíquelo en recepción o a {contacto}.</p>
        <h2>Transferencias y encargados</h2>
        <p>
          Sus datos no se transfieren a terceros sin su consentimiento, salvo los casos que la ley permite (por ejemplo, autoridades sanitarias o atención de una urgencia). Para
          llevar su expediente electrónico utilizo el servicio {LEGAL.producto}, que trata sus datos por mi cuenta como encargado, con medidas de seguridad y sin usarlos para fines
          propios. Si usted lo solicita, sus datos podrán compartirse con otros médicos o laboratorios que participen en su atención.
        </p>
        <h2>Sus derechos (ARCO) y revocación del consentimiento</h2>
        <p>
          Usted puede acceder a sus datos, rectificarlos, cancelarlos u oponerse a su tratamiento, así como revocar su consentimiento, presentando una solicitud por escrito en el
          consultorio o a {contacto}, con su nombre, el derecho que desea ejercer, la descripción de los datos y una identificación. Responderé en un máximo de 20 días hábiles. La
          información clínica que la NOM-004-SSA3-2012 obliga a conservar (al menos 5 años) no podrá eliminarse antes de ese plazo.
        </p>
        <h2>Cambios al aviso</h2>
        <p>Cualquier cambio estará disponible en el consultorio y se le informará en su siguiente consulta.</p>
        <div className="mt-8 grid grid-cols-2 gap-10 pt-6 text-center text-[11px]">
          <div className="border-t border-slate-800 pt-1">
            Nombre y firma del paciente o representante
            <br />
            Otorgo mi consentimiento expreso para el tratamiento de mis datos sensibles
          </div>
          <div className="border-t border-slate-800 pt-1">Fecha</div>
        </div>
        <hr className="my-6 border-dashed border-slate-400 print:break-before-page print:border-0" />
        <section className="rounded border-2 border-slate-800 p-4">
          <h2 className="!mt-0 text-center text-base">Aviso de privacidad simplificado</h2>
          <p>
            {nombre} ({m.consultorio}, {m.direccion}) trata sus datos de identificación, contacto y salud para brindarle atención médica, integrar su expediente clínico, agendar y
            recordarle sus citas y entregarle sus resultados. Puede negarse a recibir información de campañas de salud. Consulte el aviso integral en recepción o solicítelo a{' '}
            {contacto}.
          </p>
        </section>
      </article>
    </main>
  )
}
