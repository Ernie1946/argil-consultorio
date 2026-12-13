-- =====================================================================
-- ARGIL Consultorio · 06 · Suscripción (Stripe)
-- ---------------------------------------------------------------------
--  · 30 días de prueba desde el registro; después, para seguir
--    capturando hace falta la suscripción mensual o anual.
--  · Sin suscripción vigente el médico (y su asistente) SIEMPRE pueden
--    consultar, imprimir y compartir lo que ya tienen; solo se bloquea
--    capturar cosas nuevas.
--  · La tabla de suscripción solo la escribe la función "stripe"
--    (Edge Function con la llave secreta, que nunca está en la app).
--  · Re-ejecutable. Supabase → SQL Editor → Run.
-- =====================================================================

CREATE TABLE IF NOT EXISTS public.suscripcion (
  medico_id           uuid PRIMARY KEY REFERENCES public.medico(id) ON DELETE CASCADE,
  stripe_cliente      text UNIQUE,
  stripe_suscripcion  text UNIQUE,
  estado              text NOT NULL DEFAULT 'sin_suscripcion',
  plan                text CHECK (plan IN ('mensual','anual')),
  periodo_fin         timestamptz,
  cancelar_al_final   boolean NOT NULL DEFAULT false,
  actualizado_en      timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.suscripcion ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS suscripcion_lee ON public.suscripcion;
CREATE POLICY suscripcion_lee ON public.suscripcion FOR SELECT TO authenticated USING (medico_id = auth.uid());
REVOKE ALL ON public.suscripcion FROM anon, authenticated;
GRANT SELECT ON public.suscripcion TO authenticated;

-- ¿Puede este consultorio capturar? (prueba vigente o suscripción al corriente)
-- past_due: Stripe está reintentando el cobro; se da un margen de 3 días tras el periodo.
CREATE OR REPLACE FUNCTION public.acceso_vigente(p_medico uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
  SELECT coalesce((SELECT m.prueba_hasta >= (now() AT TIME ZONE 'America/Mexico_City')::date FROM public.medico m WHERE m.id = p_medico), false)
      OR EXISTS (SELECT 1 FROM public.suscripcion s
                  WHERE s.medico_id = p_medico
                    AND s.estado IN ('active','trialing','past_due')
                    AND (s.periodo_fin IS NULL OR s.periodo_fin > now() - interval '3 days'))
$$;

-- Bloquea solo la captura nueva
CREATE OR REPLACE FUNCTION public.tg_exige_suscripcion()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
BEGIN
  IF NOT public.acceso_vigente(NEW.medico_id) THEN
    RAISE EXCEPTION 'Tu periodo de prueba terminó. Puedes consultar e imprimir todo lo que ya tienes; para seguir capturando activa la suscripción en «Mi consultorio → Suscripción».'
      USING ERRCODE = 'P0001';
  END IF;
  RETURN NEW;
END $$;

DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['paciente','cita','nota','receta','orden_estudio','resultado','prevencion'] LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_exige_suscripcion ON public.%I', t);
    EXECUTE format('CREATE TRIGGER trg_exige_suscripcion BEFORE INSERT ON public.%I FOR EACH ROW EXECUTE FUNCTION public.tg_exige_suscripcion()', t);
  END LOOP;
END $$;

REVOKE ALL ON FUNCTION public.acceso_vigente(uuid), public.tg_exige_suscripcion() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.acceso_vigente(uuid) TO authenticated;

-- ---------------------------------------------------------------------
-- Indicadores del consultorio (solo el médico)
-- ---------------------------------------------------------------------
-- Resumen de un periodo: citas, asistencia, pacientes nuevos y
-- recurrentes, ocupación de la agenda, recetas y diagnósticos frecuentes.
CREATE OR REPLACE FUNCTION public.indicadores(p_desde date, p_hasta date)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  m public.medico;
  v_ini timestamptz := (p_desde::timestamp AT TIME ZONE 'America/Mexico_City');
  v_fin timestamptz := ((p_hasta + 1)::timestamp AT TIME ZONE 'America/Mexico_City');
  v_huecos integer := 0;
  d date;
  tramo text;
  a integer;
  b integer;
BEGIN
  SELECT * INTO m FROM public.medico WHERE id = auth.uid();
  IF m.id IS NULL THEN RAISE EXCEPTION 'Solo el médico ve los indicadores' USING ERRCODE = 'P0001'; END IF;
  IF p_hasta < p_desde OR p_hasta - p_desde > 400 THEN RAISE EXCEPTION 'Periodo no válido' USING ERRCODE = 'P0001'; END IF;

  -- Horarios disponibles en el periodo según el horario de consulta
  d := p_desde;
  WHILE d <= p_hasta LOOP
    FOREACH tramo IN ARRAY string_to_array(coalesce(m.horario ->> extract(isodow FROM d)::int::text, ''), ',') LOOP
      IF tramo ~ '^\d{2}:\d{2}-\d{2}:\d{2}$' THEN
        a := split_part(split_part(tramo, '-', 1), ':', 1)::int * 60 + split_part(split_part(tramo, '-', 1), ':', 2)::int;
        b := split_part(split_part(tramo, '-', 2), ':', 1)::int * 60 + split_part(split_part(tramo, '-', 2), ':', 2)::int;
        v_huecos := v_huecos + greatest(0, (b - a) / m.duracion_min);
      END IF;
    END LOOP;
    d := d + 1;
  END LOOP;

  RETURN (
    WITH c AS (
      SELECT * FROM public.cita WHERE medico_id = m.id AND inicio >= v_ini AND inicio < v_fin
    ), atendidos AS (
      SELECT DISTINCT paciente_id FROM c WHERE estado = 'atendida'
    ), previos AS (
      SELECT DISTINCT paciente_id FROM public.cita WHERE medico_id = m.id AND estado = 'atendida' AND inicio < v_ini
    ), dx AS (
      SELECT x ->> 'clave' AS clave, max(x ->> 'nombre') AS nombre, count(*) AS n
      FROM public.nota n, jsonb_array_elements(n.diagnosticos) x
      WHERE n.medico_id = m.id AND n.estado = 'firmada' AND n.firmada_en >= v_ini AND n.firmada_en < v_fin
      GROUP BY 1 ORDER BY 3 DESC, 1 LIMIT 10
    ), semanas AS (
      SELECT to_char(date_trunc('week', inicio AT TIME ZONE 'America/Mexico_City'), 'YYYY-MM-DD') AS semana,
             count(*) FILTER (WHERE estado = 'atendida') AS atendidas,
             count(*) FILTER (WHERE estado IN ('cancelada','no_asistio')) AS perdidas
      FROM c GROUP BY 1 ORDER BY 1
    )
    SELECT jsonb_build_object(
      'citas', (SELECT count(*) FROM c WHERE estado <> 'cancelada'),
      'atendidas', (SELECT count(*) FROM c WHERE estado = 'atendida'),
      'canceladas', (SELECT count(*) FROM c WHERE estado = 'cancelada'),
      'no_asistio', (SELECT count(*) FROM c WHERE estado = 'no_asistio'),
      'canceladas_paciente', (SELECT count(*) FROM c WHERE respuesta_paciente = 'cancela'),
      'confirmadas_paciente', (SELECT count(*) FROM c WHERE respuesta_paciente = 'confirma'),
      'primera_vez', (SELECT count(*) FROM c WHERE estado = 'atendida' AND tipo = 'primera'),
      'pacientes_atendidos', (SELECT count(*) FROM atendidos),
      'pacientes_nuevos', (SELECT count(*) FROM atendidos WHERE paciente_id NOT IN (SELECT paciente_id FROM previos)),
      'pacientes_recurrentes', (SELECT count(*) FROM atendidos WHERE paciente_id IN (SELECT paciente_id FROM previos)),
      'pacientes_registrados', (SELECT count(*) FROM public.paciente WHERE medico_id = m.id AND activo AND creado_en >= v_ini AND creado_en < v_fin),
      'horarios_disponibles', v_huecos,
      'recetas', (SELECT count(*) FROM public.receta WHERE medico_id = m.id AND anulada_en IS NULL AND creada_en >= v_ini AND creada_en < v_fin),
      'ordenes', (SELECT count(*) FROM public.orden_estudio WHERE medico_id = m.id AND anulada_en IS NULL AND creada_en >= v_ini AND creada_en < v_fin),
      'resultados_compartidos', (SELECT count(*) FROM public.enlace_paciente WHERE medico_id = m.id AND creado_en >= v_ini AND creado_en < v_fin),
      'diagnosticos', coalesce((SELECT jsonb_agg(jsonb_build_object('clave', clave, 'nombre', nombre, 'n', n)) FROM dx), '[]'::jsonb),
      'semanas', coalesce((SELECT jsonb_agg(jsonb_build_object('semana', semana, 'atendidas', atendidas, 'perdidas', perdidas)) FROM semanas), '[]'::jsonb)
    )
  );
END $$;
REVOKE ALL ON FUNCTION public.indicadores(date, date) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.indicadores(date, date) TO authenticated;

SELECT 'Suscripción e indicadores: listo' AS resultado;
