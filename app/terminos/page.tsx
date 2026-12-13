import type { Metadata } from 'next'
import { PaginaLegal } from '@/components/Legal'
import { LEGAL } from '@/lib/legal'
import { DIAS_PRUEBA, PLANES, pesos } from '@/lib/planes'

export const metadata: Metadata = { title: 'Términos de uso · ARGIL Consultorio' }

export default function Terminos() {
  return (
    <PaginaLegal titulo="Términos de uso" actualizado={LEGAL.actualizado}>
      <p>
        Estos términos regulan el uso de {LEGAL.producto} ({LEGAL.sitio}), servicio en línea de agenda y expediente clínico para consultorios, prestado por {LEGAL.titular} («ARGIL»).
        Al crear una cuenta los aceptas.
      </p>
      <h2>1. Cuenta</h2>
      <ul>
        <li>El servicio es para profesionales de la salud con cédula profesional vigente y para el personal que ellos autoricen.</li>
        <li>Cada persona usa su propia cuenta y es responsable de mantener su contraseña en secreto. El médico es responsable de dar y quitar acceso a su personal.</li>
      </ul>
      <h2>2. Prueba, precio y pago</h2>
      <ul>
        <li>Los primeros {DIAS_PRUEBA} días son gratuitos y no piden tarjeta.</li>
        <li>
          Después, el servicio cuesta {pesos(PLANES.mensual.precio)} al mes o {pesos(PLANES.anual.precio)} al año, IVA incluido, sin límite de pacientes. El cobro es por adelantado y
          automático a través de Stripe.
        </li>
        <li>Puedes cancelar en cualquier momento desde «Suscripción → Administrar pago»; el servicio sigue activo hasta el final del periodo pagado. No hay reembolsos por periodos parciales.</li>
        <li>Si necesitas factura (CFDI), solicítala a {LEGAL.correo} dentro del mes del cobro, con tu constancia de situación fiscal.</li>
        <li>Avisaremos con al menos 30 días cualquier cambio de precio.</li>
      </ul>
      <h2>3. Sin suscripción vigente tus datos siguen siendo tuyos</h2>
      <p>
        Si termina la prueba o la suscripción, podrás seguir entrando para consultar, imprimir y compartir la información que capturaste; solo se bloquea capturar información nueva.
        A solicitud te entregamos una copia de tus datos en formato electrónico. Si cancelas tu cuenta, conservaremos los expedientes el tiempo que exige la NOM-004-SSA3-2012 (al
        menos 5 años desde el último acto médico) y después los eliminaremos.
      </p>
      <h2>4. Responsabilidad clínica</h2>
      <p>
        {LEGAL.producto} es una herramienta de apoyo. Las decisiones clínicas, el contenido de las notas, recetas y órdenes, y el uso de las escalas, metas y recordatorios que
        muestra el sistema (por ejemplo, riesgo cardiovascular, tamizajes y vacunas) son responsabilidad exclusiva del médico, quien debe verificarlos con su criterio y la
        normativa vigente. El catálogo de medicamentos se basa en el Compendio Nacional de Insumos para la Salud y puede no estar actualizado. El médico es el responsable del
        tratamiento de los datos de sus pacientes y de darles su aviso de privacidad.
      </p>
      <h2>5. Uso permitido</h2>
      <p>No está permitido usar el servicio para fines ilícitos, intentar acceder a información de otros consultorios, ni interferir con su funcionamiento.</p>
      <h2>6. Disponibilidad y respaldo</h2>
      <p>
        Procuramos que el servicio esté disponible siempre y respaldamos la información diariamente a través de nuestro proveedor de base de datos, pero puede haber interrupciones por
        mantenimiento o causas ajenas. ARGIL no responde por daños indirectos derivados de una interrupción.
      </p>
      <h2>7. Cambios y contacto</h2>
      <p>
        Podemos actualizar estos términos; los cambios se publicarán aquí con su fecha. Dudas y soporte: <a href={`mailto:${LEGAL.correo}`}>{LEGAL.correo}</a>. Para cualquier
        controversia se aplican las leyes mexicanas y los tribunales de Chihuahua, Chihuahua.
      </p>
    </PaginaLegal>
  )
}
