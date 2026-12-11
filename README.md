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

## Base de datos (Supabase → SQL Editor, en este orden)
1. `supabase/sql/01_nucleo.sql`
2. `supabase/sql/02_cie10_01_de_14.sql` … `02_cie10_14_de_14.sql`
3. `supabase/sql/03_medicamentos_1_de_4.sql` … `03_medicamentos_4_de_4.sql`

Todos se pueden volver a correr sin dañar nada.

## Variables (.env.local y Netlify)
Ver `.env.example`. Solo la URL y la llave **publicable**. La llave secreta nunca va en la app.
