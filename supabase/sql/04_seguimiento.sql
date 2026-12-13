-- =====================================================================
-- ARGIL Consultorio · 04 · Resultados, enlace al paciente y seguimiento
-- ---------------------------------------------------------------------
--  · Resultados de estudios: archivo (PDF o foto) y valores clave que
--    alimentan las gráficas de control (HbA1c, lípidos, creatinina…).
--  · Enlace seguro para el paciente: token aleatorio de 256 bits (se
--    guarda solo su huella SHA-256), vence y se puede revocar.
--  · Perfil de riesgo (tabaquismo, tratamiento antihipertensivo) para el
--    riesgo cardiovascular, y registro de tamizajes y vacunas.
--  · Solo el médico: la asistente no ve nada de esto.
--  · Toda tabla con RLS. Re-ejecutable. Supabase → SQL Editor → Run.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Tablas
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.resultado (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  medico_id       uuid NOT NULL REFERENCES public.medico(id) ON DELETE CASCADE,
  paciente_id     uuid NOT NULL REFERENCES public.paciente(id) ON DELETE CASCADE,
  orden_id        uuid REFERENCES public.orden_estudio(id) ON DELETE SET NULL,
  fecha           date NOT NULL,
  estudio         text NOT NULL CHECK (length(btrim(estudio)) BETWEEN 2 AND 300),
  valores         jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(valores) = 'object'),
  interpretacion  text CHECK (length(interpretacion) <= 4000),
  archivo_path    text,
  archivo_nombre  text,
  archivo_tipo    text,
  creado_por      uuid DEFAULT auth.uid(),
  creado_en       timestamptz NOT NULL DEFAULT now(),
  actualizado_en  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS resultado_paciente_idx ON public.resultado (paciente_id, fecha DESC);

CREATE TABLE IF NOT EXISTS public.enlace_paciente (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  medico_id     uuid NOT NULL REFERENCES public.medico(id) ON DELETE CASCADE,
  paciente_id   uuid NOT NULL REFERENCES public.paciente(id) ON DELETE CASCADE,
  token_hash    text NOT NULL UNIQUE,
  resultados    uuid[] NOT NULL CHECK (cardinality(resultados) BETWEEN 1 AND 50),
  archivos      jsonb NOT NULL DEFAULT '{}'::jsonb,
  expira_en     timestamptz NOT NULL,
  creado_en     timestamptz NOT NULL DEFAULT now(),
  revocado_en   timestamptz,
  accesos       integer NOT NULL DEFAULT 0,
  ultimo_acceso timestamptz
);
CREATE INDEX IF NOT EXISTS enlace_paciente_idx ON public.enlace_paciente (paciente_id, creado_en DESC);

CREATE TABLE IF NOT EXISTS public.perfil_clinico (
  paciente_id      uuid PRIMARY KEY REFERENCES public.paciente(id) ON DELETE CASCADE,
  medico_id        uuid NOT NULL REFERENCES public.medico(id) ON DELETE CASCADE,
  tabaquismo       boolean NOT NULL DEFAULT false,
  tratamiento_ha   boolean NOT NULL DEFAULT false,
  actualizado_en   timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.prevencion (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  medico_id    uuid NOT NULL REFERENCES public.medico(id) ON DELETE CASCADE,
  paciente_id  uuid NOT NULL REFERENCES public.paciente(id) ON DELETE CASCADE,
  clave        text NOT NULL CHECK (clave ~ '^[a-z0-9_]{2,40}$'),
  fecha        date NOT NULL,
  nota         text CHECK (length(nota) <= 500),
  creado_por   uuid DEFAULT auth.uid(),
  creado_en    timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS prevencion_paciente_idx ON public.prevencion (paciente_id, clave, fecha DESC);

-- ---------------------------------------------------------------------
-- 2. Seguridad (solo el médico titular)
-- ---------------------------------------------------------------------
ALTER TABLE public.resultado ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.enlace_paciente ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.perfil_clinico ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.prevencion ENABLE ROW LEVEL SECURITY;

DO $$
DECLARE t text; p record;
BEGIN
  FOREACH t IN ARRAY ARRAY['resultado','enlace_paciente','perfil_clinico','prevencion'] LOOP
    FOR p IN SELECT policyname FROM pg_policies WHERE schemaname = 'public' AND tablename = t LOOP
      EXECUTE format('DROP POLICY %I ON public.%I', p.policyname, t);
    END LOOP;
  END LOOP;
END $$;

CREATE POLICY resultado_lee    ON public.resultado FOR SELECT TO authenticated USING (medico_id = auth.uid());
CREATE POLICY resultado_crea   ON public.resultado FOR INSERT TO authenticated WITH CHECK (medico_id = auth.uid());
CREATE POLICY resultado_cambia ON public.resultado FOR UPDATE TO authenticated USING (medico_id = auth.uid()) WITH CHECK (medico_id = auth.uid());
CREATE POLICY enlace_lee       ON public.enlace_paciente FOR SELECT TO authenticated USING (medico_id = auth.uid());
CREATE POLICY perfil_lee       ON public.perfil_clinico FOR SELECT TO authenticated USING (medico_id = auth.uid());
CREATE POLICY perfil_crea      ON public.perfil_clinico FOR INSERT TO authenticated WITH CHECK (medico_id = auth.uid());
CREATE POLICY perfil_cambia    ON public.perfil_clinico FOR UPDATE TO authenticated USING (medico_id = auth.uid()) WITH CHECK (medico_id = auth.uid());
CREATE POLICY prevencion_lee   ON public.prevencion FOR SELECT TO authenticated USING (medico_id = auth.uid());
CREATE POLICY prevencion_crea  ON public.prevencion FOR INSERT TO authenticated WITH CHECK (medico_id = auth.uid());
CREATE POLICY prevencion_borra ON public.prevencion FOR DELETE TO authenticated USING (medico_id = auth.uid());

REVOKE ALL ON public.resultado, public.enlace_paciente, public.perfil_clinico, public.prevencion FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON public.resultado TO authenticated;
GRANT SELECT ON public.enlace_paciente TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.perfil_clinico TO authenticated;
GRANT SELECT, INSERT, DELETE ON public.prevencion TO authenticated;

-- ---------------------------------------------------------------------
-- 3. Reglas
-- ---------------------------------------------------------------------
-- El paciente (y la orden, si se indica) deben ser del mismo médico.
-- Los valores son números de una lista conocida.
CREATE OR REPLACE FUNCTION public.tg_resultado_valida()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE k text; v jsonb;
BEGIN
  IF TG_OP = 'UPDATE' THEN
    NEW.medico_id := OLD.medico_id;
    IF coalesce(current_setting('argil.fusion', true), '') <> 'si' THEN NEW.paciente_id := OLD.paciente_id; END IF;
    NEW.creado_en := OLD.creado_en;
    NEW.creado_por := OLD.creado_por;
    NEW.actualizado_en := now();
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.paciente WHERE id = NEW.paciente_id AND medico_id = NEW.medico_id) THEN
    RAISE EXCEPTION 'El paciente no es de este consultorio';
  END IF;
  IF NEW.orden_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.orden_estudio WHERE id = NEW.orden_id AND paciente_id = NEW.paciente_id) THEN
    RAISE EXCEPTION 'La orden no es de este paciente';
  END IF;
  IF NEW.fecha > (now() AT TIME ZONE 'America/Mexico_City')::date + 1 OR NEW.fecha < DATE '1900-01-01' THEN
    RAISE EXCEPTION 'La fecha del resultado no es válida';
  END IF;
  FOR k, v IN SELECT * FROM jsonb_each(NEW.valores) LOOP
    IF k NOT IN ('hba1c','glucosa','colesterol','hdl','ldl','trigliceridos','creatinina','tfg','acr','acido_urico','tsh','hemoglobina','alt','ast','potasio','sodio') THEN
      RAISE EXCEPTION 'Valor desconocido: %', k;
    END IF;
    IF jsonb_typeof(v) <> 'number' OR (v #>> '{}')::numeric <= 0 OR (v #>> '{}')::numeric >= 100000 THEN
      RAISE EXCEPTION 'El valor de % no es válido', k;
    END IF;
  END LOOP;
  IF NEW.archivo_path IS NOT NULL AND split_part(NEW.archivo_path, '/', 1) <> NEW.medico_id::text THEN
    RAISE EXCEPTION 'Archivo no válido';
  END IF;
  NEW.estudio := btrim(NEW.estudio);
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS trg_resultado_valida ON public.resultado;
CREATE TRIGGER trg_resultado_valida BEFORE INSERT OR UPDATE ON public.resultado FOR EACH ROW EXECUTE FUNCTION public.tg_resultado_valida();

CREATE OR REPLACE FUNCTION public.tg_mismo_paciente()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.paciente WHERE id = NEW.paciente_id AND medico_id = NEW.medico_id) THEN
    RAISE EXCEPTION 'El paciente no es de este consultorio';
  END IF;
  IF TG_TABLE_NAME = 'prevencion' THEN
    IF (to_jsonb(NEW) ->> 'fecha')::date > (now() AT TIME ZONE 'America/Mexico_City')::date OR (to_jsonb(NEW) ->> 'fecha')::date < DATE '1900-01-01' THEN
      RAISE EXCEPTION 'La fecha no puede ser futura';
    END IF;
  END IF;
  IF TG_TABLE_NAME = 'perfil_clinico' THEN
    NEW := jsonb_populate_record(NEW, jsonb_build_object('actualizado_en', now()));
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS trg_mismo_paciente ON public.perfil_clinico;
CREATE TRIGGER trg_mismo_paciente BEFORE INSERT OR UPDATE ON public.perfil_clinico FOR EACH ROW EXECUTE FUNCTION public.tg_mismo_paciente();
DROP TRIGGER IF EXISTS trg_mismo_paciente ON public.prevencion;
CREATE TRIGGER trg_mismo_paciente BEFORE INSERT ON public.prevencion FOR EACH ROW EXECUTE FUNCTION public.tg_mismo_paciente();

-- Bitácora: ahora también para tablas sin columna id y para borrados
CREATE OR REPLACE FUNCTION public.tg_bitacora()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE r jsonb := CASE WHEN TG_OP = 'DELETE' THEN to_jsonb(OLD) ELSE to_jsonb(NEW) END;
BEGIN
  INSERT INTO public.bitacora (medico_id, usuario_id, tabla, registro_id, accion, detalle)
  VALUES ((r ->> 'medico_id')::uuid, auth.uid(), TG_TABLE_NAME, coalesce(r ->> 'id', r ->> 'paciente_id')::uuid, lower(TG_OP),
          CASE WHEN TG_TABLE_NAME = 'cita' THEN jsonb_build_object('estado', r ->> 'estado', 'inicio', r ->> 'inicio')
               WHEN TG_TABLE_NAME = 'prevencion' THEN jsonb_build_object('clave', r ->> 'clave', 'fecha', r ->> 'fecha') END);
  RETURN NULL;
END $$;
DROP TRIGGER IF EXISTS trg_bitacora ON public.resultado;
CREATE TRIGGER trg_bitacora AFTER INSERT OR UPDATE ON public.resultado FOR EACH ROW EXECUTE FUNCTION public.tg_bitacora();
DROP TRIGGER IF EXISTS trg_bitacora ON public.perfil_clinico;
CREATE TRIGGER trg_bitacora AFTER INSERT OR UPDATE ON public.perfil_clinico FOR EACH ROW EXECUTE FUNCTION public.tg_bitacora();
DROP TRIGGER IF EXISTS trg_bitacora ON public.prevencion;
CREATE TRIGGER trg_bitacora AFTER INSERT OR DELETE ON public.prevencion FOR EACH ROW EXECUTE FUNCTION public.tg_bitacora();

-- ---------------------------------------------------------------------
-- 4. Enlace seguro para el paciente
-- ---------------------------------------------------------------------
-- Crea el enlace y devuelve el token UNA sola vez (en la base queda su huella).
-- p_archivos: {"<id del resultado>": "<URL firmada del archivo>"} que la app
-- genera con la sesión del médico y la misma vigencia del enlace.
CREATE OR REPLACE FUNCTION public.crear_enlace(p_paciente uuid, p_resultados uuid[], p_dias integer, p_archivos jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, extensions
AS $$
DECLARE
  v_token text;
  v_id uuid;
  v_exp timestamptz;
  v_n integer;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.paciente WHERE id = p_paciente AND medico_id = auth.uid()) THEN
    RAISE EXCEPTION 'Solo el médico del paciente puede compartir sus resultados';
  END IF;
  IF p_dias IS NULL OR p_dias NOT BETWEEN 1 AND 30 THEN
    RAISE EXCEPTION 'La vigencia debe ser de 1 a 30 días';
  END IF;
  SELECT count(*) INTO v_n FROM public.resultado WHERE id = ANY (p_resultados) AND paciente_id = p_paciente AND medico_id = auth.uid();
  IF coalesce(cardinality(p_resultados), 0) = 0 OR v_n <> cardinality(p_resultados) THEN
    RAISE EXCEPTION 'Elige los resultados del paciente que quieres compartir';
  END IF;
  IF jsonb_typeof(coalesce(p_archivos, '{}'::jsonb)) <> 'object'
     OR EXISTS (SELECT 1 FROM jsonb_each(coalesce(p_archivos, '{}'::jsonb)) a
                 WHERE NOT (a.key::uuid = ANY (p_resultados)) OR jsonb_typeof(a.value) <> 'string' OR NOT (a.value #>> '{}') ~ '^https?://') THEN
    RAISE EXCEPTION 'Archivos no válidos';
  END IF;
  v_token := translate(rtrim(encode(gen_random_bytes(32), 'base64'), '='), '+/', '-_');
  v_exp := now() + make_interval(days => p_dias);
  INSERT INTO public.enlace_paciente (medico_id, paciente_id, token_hash, resultados, archivos, expira_en)
  VALUES (auth.uid(), p_paciente, encode(digest(v_token, 'sha256'), 'hex'), p_resultados, coalesce(p_archivos, '{}'::jsonb), v_exp)
  RETURNING id INTO v_id;
  INSERT INTO public.bitacora (medico_id, usuario_id, tabla, registro_id, accion, detalle)
  VALUES (auth.uid(), auth.uid(), 'enlace_paciente', v_id, 'comparte', jsonb_build_object('resultados', cardinality(p_resultados), 'dias', p_dias));
  RETURN jsonb_build_object('id', v_id, 'token', v_token, 'expira_en', v_exp);
END $$;

CREATE OR REPLACE FUNCTION public.revocar_enlace(p_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
BEGIN
  UPDATE public.enlace_paciente SET revocado_en = now() WHERE id = p_id AND medico_id = auth.uid() AND revocado_en IS NULL;
  IF NOT FOUND THEN RAISE EXCEPTION 'Enlace no encontrado o ya revocado'; END IF;
  INSERT INTO public.bitacora (medico_id, usuario_id, tabla, registro_id, accion) VALUES (auth.uid(), auth.uid(), 'enlace_paciente', p_id, 'revoca');
END $$;

-- Lo que ve el paciente con su enlace (sin cuenta). Devuelve null si el
-- token no existe, y {"estado":"vencido"} si ya venció o se revocó.
CREATE OR REPLACE FUNCTION public.ver_enlace(p_token text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, extensions
AS $$
DECLARE e public.enlace_paciente;
BEGIN
  IF p_token IS NULL OR length(p_token) <> 43 OR p_token !~ '^[A-Za-z0-9_-]+$' THEN RETURN NULL; END IF;
  SELECT * INTO e FROM public.enlace_paciente WHERE token_hash = encode(digest(p_token, 'sha256'), 'hex');
  IF NOT FOUND THEN RETURN NULL; END IF;
  IF e.revocado_en IS NOT NULL OR e.expira_en <= now() THEN
    RETURN jsonb_build_object('estado', 'vencido',
      'medico', (SELECT jsonb_build_object('nombre', m.nombre || ' ' || m.apellidos, 'telefono', m.telefono) FROM public.medico m WHERE m.id = e.medico_id));
  END IF;
  UPDATE public.enlace_paciente SET accesos = accesos + 1, ultimo_acceso = now() WHERE id = e.id;
  INSERT INTO public.bitacora (medico_id, usuario_id, tabla, registro_id, accion) VALUES (e.medico_id, NULL, 'enlace_paciente', e.id, 'paciente_consulta');
  RETURN jsonb_build_object(
    'estado', 'vigente',
    'expira_en', e.expira_en,
    'paciente', (SELECT p.nombre FROM public.paciente p WHERE p.id = e.paciente_id),
    'medico', (SELECT jsonb_build_object('nombre', m.nombre || ' ' || m.apellidos, 'especialidad', m.especialidad, 'cedula', m.cedula,
                                         'consultorio', m.consultorio, 'direccion', m.direccion, 'telefono', m.telefono)
                 FROM public.medico m WHERE m.id = e.medico_id),
    'resultados', coalesce((SELECT jsonb_agg(jsonb_build_object(
                    'id', r.id, 'fecha', r.fecha, 'estudio', r.estudio, 'valores', r.valores, 'interpretacion', r.interpretacion,
                    'archivo_nombre', r.archivo_nombre, 'archivo_tipo', r.archivo_tipo, 'url', e.archivos ->> r.id::text)
                    ORDER BY r.fecha DESC, r.estudio)
                  FROM public.resultado r WHERE r.id = ANY (e.resultados) AND r.paciente_id = e.paciente_id), '[]'::jsonb));
END $$;

REVOKE ALL ON FUNCTION public.tg_resultado_valida(), public.tg_mismo_paciente(), public.tg_bitacora(),
  public.crear_enlace(uuid, uuid[], integer, jsonb), public.revocar_enlace(uuid), public.ver_enlace(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.crear_enlace(uuid, uuid[], integer, jsonb), public.revocar_enlace(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.ver_enlace(text) TO anon, authenticated;

-- ---------------------------------------------------------------------
-- 5. Archivos de resultados (privados, solo el médico)
-- ---------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('resultados', 'resultados', false, 10485760, ARRAY['application/pdf','image/jpeg','image/png','image/webp'])
ON CONFLICT (id) DO UPDATE SET public = false, file_size_limit = EXCLUDED.file_size_limit, allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS resultados_lee ON storage.objects;
DROP POLICY IF EXISTS resultados_sube ON storage.objects;
DROP POLICY IF EXISTS resultados_borra ON storage.objects;
CREATE POLICY resultados_lee ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'resultados' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY resultados_sube ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'resultados' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY resultados_borra ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'resultados' AND (storage.foldername(name))[1] = auth.uid()::text);

SELECT 'Resultados, enlace al paciente y seguimiento: listo' AS resultado;
