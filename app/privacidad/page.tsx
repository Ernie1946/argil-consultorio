import type { Metadata } from 'next'
import { PaginaLegal } from '@/components/Legal'
import { LEGAL } from '@/lib/legal'

export const metadata: Metadata = { title: 'Aviso de privacidad · ARGIL Consultorio' }

// Aviso de privacidad integral (LFPDPPP, DOF 20-03-2025, art. 15)
export default function Privacidad() {
  return (
    <PaginaLegal titulo="Aviso de privacidad integral" actualizado={LEGAL.actualizado}>
      <h2>1. Responsable</h2>
      <p>
        {LEGAL.titular}, con domicilio en {LEGAL.domicilio} (en adelante, «ARGIL»), es responsable del tratamiento de los datos personales de las personas usuarias de {LEGAL.producto}{' '}
        ({LEGAL.sitio}): médicos y su personal de apoyo. Contacto: <a href={`mailto:${LEGAL.correo}`}>{LEGAL.correo}</a>.
      </p>

      <h2>2. Datos de los pacientes: el médico es el responsable</h2>
      <p>
        Los datos de los pacientes que cada médico captura en {LEGAL.producto} (identificación, contacto y expediente clínico, que incluye datos personales sensibles de salud) son
        responsabilidad de ese médico, quien debe dar a sus pacientes su propio aviso de privacidad. ARGIL actúa como <strong>persona encargada</strong>: trata esos datos solo por
        cuenta del médico y para prestarle el servicio; no los usa para fines propios, no los vende, no los comparte con terceros salvo los proveedores de infraestructura
        indicados abajo, y los resguarda con medidas de seguridad administrativas, técnicas y físicas. El sistema ofrece a cada médico un modelo de aviso para sus pacientes.
      </p>

      <h2>3. Datos personales que tratamos de las personas usuarias</h2>
      <ul>
        <li>Identificación y profesión: nombre, especialidad, cédula profesional y de especialidad, universidad.</li>
        <li>Contacto: correo electrónico, teléfono, nombre y domicilio del consultorio, logotipo.</li>
        <li>Cuenta: contraseña (se guarda cifrada), registros de acceso y de actividad (bitácora).</li>
        <li>Facturación: estado de la suscripción. Los datos de la tarjeta los recaba y guarda directamente Stripe; ARGIL no los conoce.</li>
      </ul>
      <p>De las personas usuarias no recabamos datos personales sensibles.</p>

      <h2>4. Finalidades</h2>
      <p>Finalidades necesarias para el servicio (no requieren consentimiento adicional por ser indispensables para la relación):</p>
      <ul>
        <li>Crear y administrar la cuenta, autenticar el acceso y dar soporte.</li>
        <li>Prestar el servicio: agenda, expediente, recetas, órdenes, resultados y avisos a pacientes por cuenta del médico.</li>
        <li>Cobrar la suscripción y cumplir obligaciones fiscales.</li>
        <li>Seguridad, prevención de fraude y cumplimiento de la normativa sanitaria (bitácora de accesos, NOM-004-SSA3-2012).</li>
      </ul>
      <p>Finalidades que requieren tu consentimiento y a las que puedes negarte sin perder el servicio:</p>
      <ul>
        <li>Enviarte novedades del producto y encuestas de satisfacción.</li>
      </ul>
      <p>
        Si no deseas que tus datos se usen para estas finalidades, escribe a <a href={`mailto:${LEGAL.correo}`}>{LEGAL.correo}</a> con el asunto «No envíos».
      </p>

      <h2>5. Proveedores y transferencias</h2>
      <p>
        Para operar usamos proveedores que tratan datos por nuestra cuenta, con obligaciones de confidencialidad: Supabase (base de datos y archivos), Netlify (alojamiento de la
        aplicación), Resend (envío de correos), Stripe (cobro) y OpenAI (transcripción del dictado por voz: recibe solo el audio que el médico dicta, lo convierte en texto y no lo
        conservamos). Algunos de sus servidores pueden estar fuera de México. No realizamos transferencias que requieran tu
        consentimiento.
      </p>

      <h2>6. Opciones para limitar el uso o divulgación</h2>
      <p>
        Puedes pedir que dejemos de enviarte comunicaciones no indispensables escribiendo a <a href={`mailto:${LEGAL.correo}`}>{LEGAL.correo}</a>.
      </p>

      <h2>7. Derechos ARCO y revocación del consentimiento</h2>
      <p>
        Puedes acceder a tus datos, rectificarlos, cancelarlos u oponerte a su tratamiento (derechos ARCO), y revocar tu consentimiento, enviando una solicitud a{' '}
        <a href={`mailto:${LEGAL.correo}`}>{LEGAL.correo}</a> con: tu nombre y correo de la cuenta, el derecho que deseas ejercer, la descripción clara de los datos y un documento que
        acredite tu identidad. Te responderemos en un máximo de 20 días hábiles y, si procede, haremos efectiva la solicitud dentro de los 15 días hábiles siguientes. Los datos que
        la normativa sanitaria o fiscal obliga a conservar se bloquearán en lugar de eliminarse durante el plazo legal. Si un paciente quiere ejercer sus derechos sobre su
        expediente, debe dirigirse a su médico.
      </p>

      <h2>8. Cookies</h2>
      <p>Usamos únicamente cookies técnicas necesarias para mantener tu sesión iniciada. No usamos cookies de publicidad ni de rastreo.</p>

      <h2>9. Cambios a este aviso</h2>
      <p>Cualquier cambio se publicará en esta página con su fecha de actualización y, si es relevante, te lo avisaremos por correo o dentro del sistema.</p>

      <p className="text-xs text-slate-500">
        Autoridad: si consideras que tu derecho a la protección de datos ha sido vulnerado, puedes acudir a la Secretaría Anticorrupción y Buen Gobierno.
      </p>
    </PaginaLegal>
  )
}
