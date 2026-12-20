// Generado a partir de la presentación de ARGIL Consultorio. Contenido fijo, escrito por nosotros.
export type Diapositiva = { id: string; clase: string; titulo: string; html: string }

export const DIAPOSITIVAS: Diapositiva[] = [
  {
    "id": "portada",
    "clase": "oscuro",
    "titulo": "ARGIL Consultorio",
    "html": "<img src=\"/presentacion/logo.png\" alt=\"Logotipo de ARGIL: una letra A verde con una flecha amarilla ascendente, entre los signos &lt; y &gt;\" style=\"position:absolute;right:160px;top:240px;width:560px;height:560px;object-fit:contain\">\n<div style=\"position:absolute;left:128px;top:250px;width:1060px\">\n<p class=\"ceja\">Expediente clínico y agenda</p>\n<h1>ARGIL Consultorio</h1>\n<p style=\"font-size:40px;line-height:1.3;margin-top:32px;color:#E6F0EE\">Menos papeleo, más medicina. Y pacientes crónicos mejor controlados.</p>\n<p style=\"font-size:30px;margin-top:72px\">Dr. Ernesto Ávila Valdez · Médico anestesiólogo</p>\n<p style=\"font-size:30px;margin-top:8px;color:#2CC28F\">consultorio.argil.org</p>\n</div>"
  },
  {
    "id": "problema",
    "clase": "",
    "titulo": "La consulta se nos va en papeleo, y el seguimiento se pierde",
    "html": "<div class=\"cabeza\">\n<p class=\"ceja\">El problema</p>\n<h2>La consulta se nos va en papeleo, y el seguimiento se pierde</h2>\n</div>\n<div class=\"tarjetas\" style=\"grid-template-columns:repeat(3,1fr)\">\n<div class=\"tarjeta aparece\"><p class=\"num\">01 · AGENDA</p><h3>Pacientes que no llegan</h3><p>Confirmar citas por teléfono consume tiempo de la asistente, y cada hueco vacío es consulta perdida.</p></div>\n<div class=\"tarjeta aparece d1\"><p class=\"num\">02 · EXPEDIENTE</p><h3>Notas y recetas a mano</h3><p>La NOM-004 pide historia clínica, notas completas y resguardo. En papel o Word es lento y se extravía.</p></div>\n<div class=\"tarjeta aparece d2\"><p class=\"num\">03 · SEGUIMIENTO</p><h3>El crónico entre consultas</h3><p>¿Cómo va su HbA1c? ¿Le toca la mastografía? Sin una vista de conjunto, se nos pasa.</p></div>\n</div>"
  },
  {
    "id": "que-es",
    "clase": "",
    "titulo": "Un solo lugar para toda la consulta, desde cualquier navegador",
    "html": "<div class=\"cabeza\">\n<p class=\"ceja\">La solución</p>\n<h2>Un solo lugar para toda la consulta, desde cualquier navegador</h2>\n</div>\n<div class=\"tarjetas\" style=\"grid-template-columns:repeat(4,1fr)\">\n<div class=\"tarjeta aparece\"><h3>Agenda</h3><p>Día y semana, cita rápida por teléfono y confirmación por WhatsApp.</p></div>\n<div class=\"tarjeta aparece d1\"><h3>Expediente</h3><p>Historia clínica y notas con CIE-10 y dictado por voz, firmadas con sello.</p></div>\n<div class=\"tarjeta aparece d2\"><h3>Receta y órdenes</h3><p>Cuadro Básico, membrete y folio. Imprimes en un clic.</p></div>\n<div class=\"tarjeta aparece d3\"><h3>Control y prevención</h3><p>Gráficas, metas, riesgo cardiovascular, tamizajes y vacunas.</p></div>\n</div>\n<p style=\"margin-top:56px\">Funciona en computadora, tableta y celular, y se instala como app. Sin servidores ni instalaciones en el consultorio.</p>"
  },
  {
    "id": "agenda",
    "clase": "",
    "titulo": "La agenda que se confirma sola",
    "html": "<div class=\"cabeza\">\n<p class=\"ceja\">Agenda</p>\n<h2>La agenda que se confirma sola</h2>\n</div>\n<div class=\"dos\" style=\"align-items:flex-start\">\n<div class=\"lista\" style=\"width:560px;flex:none\">\n<div class=\"punto\"><h3>Día y semana</h3><p>Huecos libres según tu horario; un clic para agendar.</p></div>\n<div class=\"punto\"><h3>Cita rápida por teléfono</h3><p>Basta nombre y WhatsApp. Avisa si el paciente ya está registrado.</p></div>\n<div class=\"punto\"><h3>Confirmación por WhatsApp</h3><p>El paciente confirma o cancela desde su celular y la agenda se actualiza sola.</p></div>\n</div>\n<div style=\"position:relative;width:1032px;height:560px;flex:none\">\n<img class=\"captura aparece\" src=\"/presentacion/agenda_semana.jpg\" alt=\"Vista semanal de la agenda con las citas de lunes a sábado, sus estados por color y los horarios libres\" style=\"position:absolute;left:0;top:0;width:1000px;height:276px\">\n<img class=\"cel aparece d2\" src=\"/presentacion/paciente_cita.jpg\" alt=\"Página en el celular del paciente con su cita del viernes a las 10:00 y los botones Confirmo mi asistencia y No podré asistir\" style=\"position:absolute;right:0;top:170px;width:330px;height:390px\">\n<p style=\"position:absolute;left:0;top:330px;width:600px;font-size:26px\">El paciente recibe un mensaje con fecha, hora, dirección y un enlace personal. Sin descargar nada.</p>\n</div>\n</div>\n<p class=\"pie\">Capturas del sistema con datos ficticios.</p>"
  },
  {
    "id": "consulta",
    "clase": "",
    "titulo": "La nota de la consulta, con todo a la vista",
    "html": "<div class=\"cabeza\">\n<p class=\"ceja\">Consulta</p>\n<h2>La nota de la consulta, con todo a la vista</h2>\n</div>\n<div class=\"dos\">\n<div class=\"lista\" style=\"width:520px;flex:none\">\n<div class=\"punto\"><h3>Historia clínica y nota</h3><p>Los apartados de la NOM-004, con dictado por voz en cada campo.</p></div>\n<div class=\"punto\"><h3>Diagnósticos CIE-10</h3><p>Búsqueda en los 12,551 códigos al escribir.</p></div>\n<div class=\"punto\"><h3>Firma con sello</h3><p>Al firmar, la nota ya no se puede modificar.</p></div>\n<div class=\"punto\"><h3>El control al lado</h3><p>Últimos valores con semáforo, riesgo cardiovascular y pendientes.</p></div>\n</div>\n<img class=\"captura aparece\" src=\"/presentacion/consulta.jpg\" alt=\"Pantalla de consulta de un paciente ficticio: a la izquierda la nota, a la derecha el panel de control con presión, HbA1c y colesterol con semáforo y el riesgo cardiovascular\" style=\"width:964px;height:560px;flex:none\">\n</div>\n<p class=\"pie\">Paciente ficticio.</p>"
  },
  {
    "id": "receta",
    "clase": "",
    "titulo": "Receta con el Cuadro Básico, lista para imprimir",
    "html": "<div class=\"cabeza\">\n<p class=\"ceja\">Receta y órdenes</p>\n<h2>Receta con el Cuadro Básico, lista para imprimir</h2>\n</div>\n<div class=\"dos\">\n<img class=\"captura aparece\" src=\"/presentacion/receta.jpg\" alt=\"Receta impresa de un paciente ficticio con membrete de la médica, folio R-000148, tres medicamentos con su indicación y las indicaciones generales\" style=\"width:476px;height:560px;flex:none\">\n<div class=\"lista\" style=\"width:1060px\">\n<div class=\"punto\"><h3>1,983 medicamentos del Compendio Nacional</h3><p>Buscas por nombre; avisa si es controlado o de alto riesgo.</p></div>\n<div class=\"punto\"><h3>Tu membrete y folio</h3><p>Cédula profesional y de especialidad, peso, talla, alergias y diagnóstico en la hoja.</p></div>\n<div class=\"punto\"><h3>Orden de estudios</h3><p>Laboratorio, imagen y gabinete marcados en un clic, con su preparación.</p></div>\n<div class=\"punto\"><h3>Anulación con registro</h3><p>Nada se borra: lo anulado queda tachado y en la bitácora.</p></div>\n</div>\n</div>"
  },
  {
    "id": "control",
    "clase": "",
    "titulo": "Un año de un paciente diabético, en una pantalla",
    "html": "<div class=\"cabeza\">\n<p class=\"ceja\">Control de crónicos</p>\n<h2>Un año de un paciente diabético, en una pantalla</h2>\n</div>\n<div class=\"dos\">\n<img class=\"captura aparece\" src=\"/presentacion/control.jpg\" alt=\"Gráficas de tendencia de un paciente ficticio: presión arterial, peso, IMC, glucosa, HbA1c, colesterol LDL, HDL, triglicéridos y TFG, cada una con su semáforo y su meta\" style=\"width:812px;height:560px;flex:none\">\n<div class=\"lista\" style=\"width:780px\">\n<div class=\"punto\"><h3>Detecta los crónicos</h3><p>Diabetes, hipertensión, dislipidemia, obesidad y ERC, a partir de los diagnósticos CIE-10.</p></div>\n<div class=\"punto\"><h3>Metas que se ajustan</h3><p>Si es diabético, la meta de LDL baja a menos de 70 y la de HbA1c a menos de 7%.</p></div>\n<div class=\"punto\"><h3>Se llena solo</h3><p>Con los signos de cada consulta y los valores de laboratorio. LDL por Friedewald y TFG por CKD-EPI 2021.</p></div>\n</div>\n</div>\n<p class=\"pie\">Paciente ficticio: HbA1c de 9.1% a 6.8% en un año.</p>"
  },
  {
    "id": "prevencion",
    "clase": "",
    "titulo": "Qué le falta a cada paciente, sin buscarlo",
    "html": "<div class=\"cabeza\">\n<p class=\"ceja\">Riesgo y prevención</p>\n<h2>Qué le falta a cada paciente, sin buscarlo</h2>\n</div>\n<div class=\"dos\">\n<div class=\"lista\" style=\"width:640px;flex:none\">\n<div class=\"punto\"><h3>Riesgo cardiovascular</h3><p>Framingham 2008 a 10 años, con los datos más recientes del expediente.</p></div>\n<div class=\"punto\"><h3>Tamizajes</h3><p>Por edad, sexo y padecimientos: mastografía, Papanicolaou o VPH, antígeno prostático, sangre oculta, fondo de ojo, pie diabético.</p></div>\n<div class=\"punto\"><h3>Vacunas del adulto</h3><p>Td, influenza, COVID-19, neumocócica, hepatitis B y herpes zóster, con su próxima fecha.</p></div>\n</div>\n<img class=\"captura aparece\" src=\"/presentacion/riesgo_prevencion.jpg\" alt=\"Riesgo cardiovascular de 27.2%, riesgo alto, y lista de tamizajes y vacunas con semáforo: al día en verde, pendientes en rojo\" style=\"width:950px;height:560px;object-fit:cover;object-position:top;flex:none\">\n</div>\n<p class=\"pie\">Basado en la Cartilla Nacional de Salud y las NOM-014, 015, 030, 037 y 041.</p>"
  },
  {
    "id": "resultados",
    "clase": "",
    "titulo": "Sus resultados en el celular, con un enlace seguro",
    "html": "<div class=\"cabeza\">\n<p class=\"ceja\">Resultados al paciente</p>\n<h2>Sus resultados en el celular, con un enlace seguro</h2>\n</div>\n<div class=\"dos\">\n<div class=\"lista\" style=\"width:1040px;flex:none\">\n<div class=\"punto\"><h3>Subes el PDF o la foto del laboratorio</h3><p>Capturas los valores clave y alimentan las gráficas de control.</p></div>\n<div class=\"punto\"><h3>Lo mandas por WhatsApp</h3><p>Un enlace personal, con tu comentario. El paciente no necesita cuenta.</p></div>\n<div class=\"punto\"><h3>Tú decides cuánto dura</h3><p>Vence solo (3 a 30 días), lo puedes revocar y ves si ya lo abrió.</p></div>\n</div>\n<img class=\"cel aparece\" src=\"/presentacion/paciente_resultados.jpg\" alt=\"Celular del paciente con sus resultados: HbA1c 6.8%, glucosa, perfil de lípidos, creatinina, TFG y el comentario de su médica\" style=\"width:300px;height:520px;flex:none\">\n</div>"
  },
  {
    "id": "seguridad",
    "clase": "",
    "titulo": "Los datos de tus pacientes, protegidos y solo tuyos",
    "html": "<div class=\"cabeza\">\n<p class=\"ceja\">Seguridad y privacidad</p>\n<h2>Los datos de tus pacientes, protegidos y solo tuyos</h2>\n</div>\n<div class=\"tarjetas\" style=\"grid-template-columns:repeat(2,1fr)\">\n<div class=\"tarjeta aparece\"><h3>Cada consultorio, aislado</h3><p>Reglas en la propia base de datos impiden que un médico vea pacientes de otro. La información viaja cifrada.</p></div>\n<div class=\"tarjeta aparece d1\"><h3>Tu asistente, solo la agenda</h3><p>Agenda, registra pacientes y signos vitales, pero no ve notas, diagnósticos ni recetas. Sin costo extra.</p></div>\n<div class=\"tarjeta aparece d2\"><h3>Bitácora de cada acceso</h3><p>Quién abrió qué expediente y cuándo; lo firmado no se modifica y lo anulado no se borra.</p></div>\n<div class=\"tarjeta aparece d3\"><h3>Aviso de privacidad para tus pacientes</h3><p>El sistema te da un modelo con tus datos, con firma de consentimiento, listo para imprimir.</p></div>\n</div>"
  },
  {
    "id": "indicadores",
    "clase": "",
    "titulo": "Cómo va tu consultorio, mes por mes",
    "html": "<div class=\"cabeza\">\n<p class=\"ceja\">Indicadores</p>\n<h2>Cómo va tu consultorio, mes por mes</h2>\n</div>\n<div class=\"dos\">\n<img class=\"captura aparece\" src=\"/presentacion/indicadores.jpg\" alt=\"Indicadores del consultorio: consultas atendidas, pacientes nuevos y recurrentes, ocupación de la agenda, inasistencia, recetas, gráfica de citas por semana y diagnósticos más frecuentes\" style=\"width:690px;height:560px;object-fit:cover;object-position:top;flex:none\">\n<div class=\"lista\" style=\"width:900px\">\n<div class=\"punto\"><h3>Ocupación e inasistencia</h3><p>Cuántos horarios llenaste y cuántos pacientes no llegaron.</p></div>\n<div class=\"punto\"><h3>Pacientes nuevos y recurrentes</h3><p>Y cuántos confirmaron o cancelaron por WhatsApp.</p></div>\n<div class=\"punto\"><h3>Diagnósticos más frecuentes</h3><p>Por mes, trimestre o año, a partir de tus notas firmadas.</p></div>\n</div>\n</div>"
  },
  {
    "id": "precio",
    "clase": "verde",
    "titulo": "$199",
    "html": "<p class=\"ceja\" style=\"color:#0E2429\">Precio</p>\n<div style=\"display:flex;gap:96px;align-items:flex-end;margin-top:24px\">\n<div><h1 style=\"font-size:160px;color:#0E2429\">$199</h1><p style=\"font-size:40px;color:#0E2429;margin-top:8px\">al mes</p></div>\n<div><h1 style=\"font-size:160px;color:#0E2429\">$1,990</h1><p style=\"font-size:40px;color:#0E2429;margin-top:8px\">al año: 2 meses gratis</p></div>\n</div>\n<p style=\"font-size:40px;color:#0E2429;margin-top:56px;font-weight:600\">IVA incluido · sin límite de pacientes · asistente y dictado por voz sin costo extra</p>\n<p style=\"font-size:40px;color:#0E2429;margin-top:16px\">30 días gratis con todas las funciones, sin tarjeta.</p>\n<div style=\"margin-top:56px;background:#0E2429;border-radius:20px;padding:32px 40px;width:1240px;box-sizing:border-box\">\n<p style=\"font-size:30px;color:#F4F7F5\"><span style=\"color:#F5C518;font-weight:700\">Lanzamiento para colegas:</span> código <b style=\"color:#F5C518\">LANZAMIENTO</b>, 3 meses a mitad de precio.</p>\n</div>"
  },
  {
    "id": "proximo",
    "clase": "oscuro",
    "titulo": "Hoy, medicina general y familiar. Después, tu especialidad",
    "html": "<div class=\"cabeza\">\n<p class=\"ceja\">Lo que viene</p>\n<h2>Hoy, medicina general y familiar. Después, tu especialidad</h2>\n</div>\n<div class=\"tarjetas\" style=\"grid-template-columns:repeat(3,1fr)\">\n<div class=\"tarjeta aparece\"><p class=\"num\">ESPECIALIDADES</p><h3>Módulos por especialidad</h3><p>Pediatría, ginecología y obstetricia, cardiología, medicina interna y más, con sus propias notas y escalas.</p></div>\n<div class=\"tarjeta aparece d1\"><p class=\"num\">CERTIFICACIÓN</p><h3>Rumbo a la NOM-024</h3><p>Intercambio de información con otros sistemas para solicitar la certificación de la DGIS.</p></div>\n<div class=\"tarjeta aparece d2\"><p class=\"num\">CITAS EN LÍNEA</p><h3>Tu página de citas</h3><p>Que el paciente elija su horario libre desde tu enlace.</p></div>\n</div>\n<p style=\"margin-top:56px\">¿Qué necesita tu especialidad? Tu opinión decide el orden.</p>"
  },
  {
    "id": "contacto",
    "clase": "oscuro",
    "titulo": "Pruébalo hoy, 30 días gratis",
    "html": "<div style=\"display:flex;gap:120px;align-items:center;height:100%\">\n<div style=\"width:1000px\">\n<p class=\"ceja\">Cómo empezar</p>\n<h1 style=\"font-size:88px\">Pruébalo hoy, 30 días gratis</h1>\n<p style=\"font-size:34px;margin-top:40px;color:#E6F0EE\">Escanea el código o entra a la página, crea tu cuenta y registra tu primer paciente en minutos.</p>\n<div style=\"margin-top:64px;display:flex;flex-direction:column;gap:20px\">\n<p style=\"font-size:40px;color:#2CC28F;font-family:'Space Grotesk',Arial,sans-serif;font-weight:700\">consultorio.argil.org</p>\n<p style=\"font-size:40px;color:#F4F7F5;font-family:'Space Grotesk',Arial,sans-serif;font-weight:700\">WhatsApp 614 488 2231</p>\n<p style=\"font-size:30px\">Código <span style=\"color:#F5C518;font-weight:700\">LANZAMIENTO</span>: 3 meses a mitad de precio</p>\n</div>\n</div>\n<div style=\"background:#FFFFFF;border-radius:28px;padding:40px;width:540px;box-sizing:border-box;flex:none\">\n<img src=\"/presentacion/qr.png\" alt=\"Código QR que abre consultorio.argil.org/registro\" style=\"display:block;width:460px;height:460px;object-fit:contain\">\n<p style=\"font-size:24px;color:#13262B;text-align:center;margin-top:16px\">Crear mi cuenta</p>\n</div>\n</div>"
  }
]
