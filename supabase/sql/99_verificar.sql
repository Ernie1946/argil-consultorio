-- Verificación rápida después de instalar (no cambia nada)
SELECT
  (SELECT count(*) FROM public.cie10)        AS cie10_debe_ser_12551,
  (SELECT count(*) FROM public.medicamento)  AS medicamentos_debe_ser_1983,
  (SELECT count(*) FROM pg_tables WHERE schemaname = 'public' AND NOT rowsecurity) AS tablas_sin_rls_debe_ser_0,
  (SELECT count(*) FROM storage.buckets WHERE id IN ('logos', 'resultados')) AS buckets_debe_ser_2,
  (SELECT count(*) FROM pg_proc WHERE proname = 'ver_enlace') AS enlace_paciente_debe_ser_1,
  (SELECT count(*) FROM pg_proc WHERE proname IN ('fusionar_pacientes', 'responder_cita')) AS agenda_debe_ser_2,
  (SELECT count(*) FROM pg_proc WHERE proname IN ('acceso_vigente', 'indicadores')) AS suscripcion_debe_ser_2;
