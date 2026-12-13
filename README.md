# ARGIL Consultorio

Expediente clínico, agenda y recetas para consultorios médicos (medicina general y especialidades).
Next.js 16 + Supabase. Cada médico es su propio consultorio; sus asistentes ven la agenda pero no lo clínico.

## Fase 1 (núcleo)
- Registro del médico (30 días de prueba) y de sus asistentes por correo invitado
- Mi consultorio: datos para el membrete, horario por día, duración de cita, logo, equipo
- Agenda del día con huecos según el horario; confirmó / llegó / no asistió / cancelar; signos vitales e IMC
- Pacientes con expediente consecutivo (P00001…)
- Consulta: historia clínica (primera vez) o nota de consulta, diagnósticos CIE-10, firma con sello SHA-256
  (pide la contraseña si la sesión tiene más de 10 minutos)
- Receta con el Cuadro Básico (CNIS, 1,983 claves; avisa controlados y alto riesgo), folio R-000001
- Orden de estudios con folio E-000001; anulación de documentos
- Hojas imprimibles tamaño carta con membrete

## Para vender
- Página de presentación en `/` (sin sesión), aviso de privacidad (`/privacidad`) y términos (`/terminos`)
- Suscripción con Stripe: 30 días de prueba, $199/mes o $1,990/año; sin suscripción se consulta todo pero no se captura
- Edge Function `supabase/functions/stripe` (checkout, portal y webhook; la llave secreta solo vive ahí)
- Indicadores del consultorio y modelo de aviso de privacidad para los pacientes del médico

## Agenda práctica
- Cita rápida por teléfono con solo nombre y WhatsApp (apellidos y sexo se completan antes de firmar o recetar)
- Vista del día y de la semana con horarios libres
- Aviso de paciente ya registrado (CURP, teléfono o nombre parecido) y fusión de expedientes duplicados
- Recordatorio por WhatsApp con enlace para que el paciente confirme o cancele sin cuenta

## Resultados y seguimiento (medicina general y familiar)
- Resultados de estudios: PDF o foto (privados) y valores clave; LDL por Friedewald y TFG por CKD-EPI 2021
- Enlace seguro para el paciente, sin cuenta: token de 256 bits, vence (1 a 30 días), se puede revocar,
  registra cuántas veces se abrió; se manda por WhatsApp
- Control de crónicos (diabetes, hipertensión, dislipidemia, obesidad, ERC según CIE-10) con gráficas
  de tendencia y semáforo de metas
- Riesgo cardiovascular a 10 años (Framingham 2008, D'Agostino)
- Tamizajes y vacunas del adulto con semáforo según edad, sexo y padecimientos (Cartilla Nacional de
  Salud, NOM-014, 015, 030, 037 y 041)

## Base de datos (Supabase → SQL Editor, en este orden)
1. `supabase/sql/01_nucleo.sql`
2. `supabase/sql/02_cie10_01_de_14.sql` … `02_cie10_14_de_14.sql`
3. `supabase/sql/03_medicamentos_1_de_4.sql` … `03_medicamentos_4_de_4.sql`
4. `supabase/sql/04_seguimiento.sql`
5. `supabase/sql/05_agenda.sql`
6. `supabase/sql/06_suscripcion.sql`

Todos se pueden volver a correr sin dañar nada.

## Variables (.env.local y Netlify)
Ver `.env.example`. Solo la URL y la llave **publicable**. La llave secreta nunca va en la app.
