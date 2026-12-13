-- =====================================================================
-- ARGIL Consultorio · 05 · Agenda práctica
-- ---------------------------------------------------------------------
--  · Cita rápida: el paciente nuevo puede quedar solo con nombre y
--    teléfono; para firmar la nota o hacer la receta se completan
--    apellidos y sexo.
--  · Pacientes duplicados: aviso al registrar y fusión de expedientes
--    (solo el médico; todo pasa al expediente que se conserva).
--  · Confirmación de cita por WhatsApp: enlace personal para que el
--    paciente confirme o cancele sin cuenta.
--  · Re-ejecutable. Supabase → SQL Editor → Run.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Paciente con datos mínimos
-- ---------------------------------------------------------------------
ALTER TABLE public.paciente ALTER COLUMN sexo DROP NOT NULL;
ALTER TABLE public.paciente ADD COLUMN IF NOT EXISTS fusionado_con uuid REFERENCES public.paciente(id);
ALTER TABLE public.paciente ADD COLUMN IF NOT EXISTS fusionado_en timestamptz;

-- Para firmar la nota y hacer la receta, la identificación debe estar completa (NOM-004)
CREATE OR REPLACE FUNCTION public.tg_exige_paciente_completo()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
BEGIN
  IF TG_TABLE_NAME = 'nota' THEN
    IF NOT (NEW.estado = 'firmada' AND OLD.estado = 'borrador') THEN RETURN NEW; END IF;
  END IF;
  IF EXISTS (SELECT 1 FROM public.paciente WHERE id = NEW.paciente_id AND (sexo IS NULL OR btrim(apellidos) = '')) THEN
    RAISE EXCEPTION 'Completa los apellidos y el sexo del paciente antes de %', CASE WHEN TG_TABLE_NAME = 'nota' THEN 'firmar la nota' ELSE 'hacer la receta' END
      USING ERRCODE = 'P0001';
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS trg_exige_paciente_completo ON public.nota;
CREATE TRIGGER trg_exige_paciente_completo BEFORE UPDATE ON public.nota FOR EACH ROW EXECUTE FUNCTION public.tg_exige_paciente_completo();
DROP TRIGGER IF EXISTS trg_exige_paciente_completo ON public.receta;
CREATE TRIGGER trg_exige_paciente_completo BEFORE INSERT ON public.receta FOR EACH ROW EXECUTE FUNCTION public.tg_exige_paciente_completo();

-- La fusión puede mover citas cerradas y resultados (mismas reglas que en 01 y 04)
CREATE OR REPLACE FUNCTION public.tg_cita_valida()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.paciente WHERE id = NEW.paciente_id AND medico_id = NEW.medico_id) THEN
    RAISE EXCEPTION 'El paciente no es de este consultorio' USING ERRCODE = 'P0001';
  END IF;
  IF TG_OP = 'UPDATE' THEN
    -- La fusión de expedientes duplicados mueve citas cerradas al expediente que se conserva
    IF current_setting('argil.fusion', true) = 'si' AND NEW.medico_id = OLD.medico_id THEN RETURN NEW; END IF;
    IF NEW.medico_id <> OLD.medico_id OR NEW.paciente_id <> OLD.paciente_id THEN
      RAISE EXCEPTION 'La cita no se puede pasar a otro médico o paciente' USING ERRCODE = 'P0001';
    END IF;
    IF OLD.estado IN ('atendida','cancelada','no_asistio') AND NEW.estado <> OLD.estado THEN
      RAISE EXCEPTION 'La cita ya está cerrada' USING ERRCODE = 'P0001';
    END IF;
    IF NEW.estado = 'en_espera' AND OLD.estado <> 'en_espera' THEN NEW.llego_en := now(); END IF;
  ELSE
    NEW.creado_por := auth.uid();
  END IF;
  RETURN NEW;
END $$;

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

-- ---------------------------------------------------------------------
-- 2. Pacientes duplicados
-- ---------------------------------------------------------------------
-- Al registrar: ¿ya existe alguien con la misma CURP, el mismo teléfono o un nombre parecido?
CREATE OR REPLACE FUNCTION public.posibles_duplicados(p_medico uuid, p_nombre text, p_apellidos text, p_telefono text, p_curp text, p_excluir uuid DEFAULT NULL)
RETURNS TABLE (id uuid, expediente text, nombre text, apellidos text, telefono text, fecha_nacimiento date, motivo text)
LANGUAGE sql
STABLE
SET search_path = pg_catalog, public, extensions
AS $$
  WITH q AS (
    SELECT lower(unaccent(btrim(coalesce(p_nombre, '') || ' ' || coalesce(p_apellidos, '')))) AS n,
           right(regexp_replace(coalesce(p_telefono, ''), '\D', '', 'g'), 10) AS t,
           nullif(upper(btrim(coalesce(p_curp, ''))), '') AS c
  )
  SELECT p.id, p.expediente, p.nombre, p.apellidos, p.telefono, p.fecha_nacimiento,
         CASE WHEN q.c IS NOT NULL AND p.curp = q.c THEN 'misma CURP'
              WHEN length(q.t) = 10 AND right(regexp_replace(coalesce(p.telefono, ''), '\D', '', 'g'), 10) = q.t THEN 'mismo teléfono'
              ELSE 'nombre parecido' END
  FROM public.paciente p, q
  WHERE p.medico_id = p_medico AND p.activo AND (p_excluir IS NULL OR p.id <> p_excluir)
    AND ((q.c IS NOT NULL AND p.curp = q.c)
      OR (length(q.t) = 10 AND right(regexp_replace(coalesce(p.telefono, ''), '\D', '', 'g'), 10) = q.t)
      OR (length(q.n) >= 5 AND similarity(lower(unaccent(p.nombre || ' ' || p.apellidos)), q.n) >= 0.55))
  ORDER BY 7, 4, 3
  LIMIT 8
$$;

-- Para revisar los que ya se duplicaron (solo el médico)
CREATE OR REPLACE FUNCTION public.pares_duplicados()
RETURNS TABLE (a uuid, b uuid, motivo text)
LANGUAGE sql
STABLE
SET search_path = pg_catalog, public, extensions
AS $$
  WITH p AS (
    SELECT id, curp, creado_en, expediente,
           right(regexp_replace(coalesce(telefono, ''), '\D', '', 'g'), 10) AS t,
           lower(unaccent(btrim(nombre || ' ' || apellidos))) AS n
    FROM public.paciente WHERE medico_id = auth.uid() AND activo
  ), pares AS (
    SELECT x.id AS a, y.id AS b, 'misma CURP' AS motivo, 1 AS o FROM p x JOIN p y ON x.curp = y.curp AND x.id <> y.id WHERE x.curp IS NOT NULL
    UNION ALL
    SELECT x.id, y.id, 'mismo nombre', 2 FROM p x JOIN p y ON x.n = y.n AND x.id <> y.id
    UNION ALL
    SELECT x.id, y.id, 'mismo teléfono y nombre parecido', 3 FROM p x JOIN p y ON x.t = y.t AND x.id <> y.id WHERE length(x.t) = 10 AND greatest(word_similarity(x.n, y.n), word_similarity(y.n, x.n)) >= 0.7
  )
  SELECT DISTINCT ON (least(pa.a, pa.b), greatest(pa.a, pa.b))
         CASE WHEN (xa.creado_en, xa.expediente) <= (xb.creado_en, xb.expediente) THEN pa.a ELSE pa.b END,
         CASE WHEN (xa.creado_en, xa.expediente) <= (xb.creado_en, xb.expediente) THEN pa.b ELSE pa.a END,
         pa.motivo
  FROM pares pa JOIN p xa ON xa.id = pa.a JOIN p xb ON xb.id = pa.b
  ORDER BY least(pa.a, pa.b), greatest(pa.a, pa.b), pa.o
  LIMIT 100
$$;

-- Fusiona p_eliminar dentro de p_conservar: citas, notas, recetas, órdenes,
-- resultados, enlaces, vacunas y perfil pasan al que se conserva; los datos
-- que le falten se toman del otro. El expediente eliminado queda inactivo
-- con la referencia (no se borra nada).
CREATE OR REPLACE FUNCTION public.fusionar_pacientes(p_conservar uuid, p_eliminar uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  c public.paciente;
  e public.paciente;
  n_citas integer;
  n_notas integer;
BEGIN
  SELECT * INTO c FROM public.paciente WHERE id = p_conservar FOR UPDATE;
  SELECT * INTO e FROM public.paciente WHERE id = p_eliminar FOR UPDATE;
  IF c.id IS NULL OR e.id IS NULL OR c.medico_id <> auth.uid() OR e.medico_id <> auth.uid() THEN
    RAISE EXCEPTION 'Solo el médico puede fusionar expedientes de su consultorio' USING ERRCODE = 'P0001';
  END IF;
  IF c.id = e.id THEN RAISE EXCEPTION 'Elige dos expedientes distintos' USING ERRCODE = 'P0001'; END IF;
  IF NOT c.activo OR NOT e.activo THEN RAISE EXCEPTION 'Uno de los expedientes ya fue fusionado' USING ERRCODE = 'P0001'; END IF;

  PERFORM set_config('argil.fusion', 'si', true);
  UPDATE public.cita SET paciente_id = c.id WHERE paciente_id = e.id;
  GET DIAGNOSTICS n_citas = ROW_COUNT;
  UPDATE public.nota SET paciente_id = c.id WHERE paciente_id = e.id;
  GET DIAGNOSTICS n_notas = ROW_COUNT;
  UPDATE public.receta SET paciente_id = c.id WHERE paciente_id = e.id;
  UPDATE public.orden_estudio SET paciente_id = c.id WHERE paciente_id = e.id;
  UPDATE public.resultado SET paciente_id = c.id WHERE paciente_id = e.id;
  UPDATE public.enlace_paciente SET paciente_id = c.id WHERE paciente_id = e.id;
  UPDATE public.prevencion SET paciente_id = c.id WHERE paciente_id = e.id;
  IF EXISTS (SELECT 1 FROM public.perfil_clinico WHERE paciente_id = c.id) THEN
    DELETE FROM public.perfil_clinico WHERE paciente_id = e.id;
  ELSE
    UPDATE public.perfil_clinico SET paciente_id = c.id WHERE paciente_id = e.id;
  END IF;

  UPDATE public.paciente SET
    apellidos = CASE WHEN btrim(apellidos) = '' THEN e.apellidos ELSE apellidos END,
    sexo = coalesce(sexo, e.sexo),
    fecha_nacimiento = coalesce(fecha_nacimiento, e.fecha_nacimiento),
    curp = coalesce(curp, e.curp),
    telefono = coalesce(nullif(btrim(telefono), ''), e.telefono),
    correo = coalesce(nullif(btrim(correo), ''), e.correo),
    direccion = coalesce(nullif(btrim(direccion), ''), e.direccion),
    tipo_sangre = coalesce(tipo_sangre, e.tipo_sangre),
    alergias = CASE WHEN nullif(btrim(alergias), '') IS NULL THEN e.alergias
                    WHEN nullif(btrim(e.alergias), '') IS NULL OR lower(btrim(alergias)) = lower(btrim(e.alergias)) THEN alergias
                    ELSE alergias || '; ' || e.alergias END,
    notas_admin = CASE WHEN nullif(btrim(notas_admin), '') IS NULL THEN e.notas_admin
                       WHEN nullif(btrim(e.notas_admin), '') IS NULL THEN notas_admin
                       ELSE notas_admin || '; ' || e.notas_admin END
  WHERE id = c.id;
  UPDATE public.paciente SET activo = false, fusionado_con = c.id, fusionado_en = now() WHERE id = e.id;
  PERFORM set_config('argil.fusion', '', true);

  INSERT INTO public.bitacora (medico_id, usuario_id, tabla, registro_id, accion, detalle)
  VALUES (c.medico_id, auth.uid(), 'paciente', c.id, 'fusiona',
          jsonb_build_object('conservado', c.expediente, 'eliminado', e.expediente, 'eliminado_id', e.id, 'citas', n_citas, 'notas', n_notas));
  RETURN jsonb_build_object('conservado', c.expediente, 'eliminado', e.expediente, 'citas', n_citas, 'notas', n_notas);
END $$;

-- ---------------------------------------------------------------------
-- 3. Confirmación de la cita por el paciente (enlace por WhatsApp)
-- ---------------------------------------------------------------------
ALTER TABLE public.cita ADD COLUMN IF NOT EXISTS confirma_hash text;
ALTER TABLE public.cita ADD COLUMN IF NOT EXISTS respuesta_paciente text CHECK (respuesta_paciente IN ('confirma','cancela'));
ALTER TABLE public.cita ADD COLUMN IF NOT EXISTS respondio_en timestamptz;
CREATE UNIQUE INDEX IF NOT EXISTS cita_confirma_hash_idx ON public.cita (confirma_hash) WHERE confirma_hash IS NOT NULL;

-- El médico o su asistente generan el enlace (cada vez uno nuevo; el anterior deja de servir)
CREATE OR REPLACE FUNCTION public.generar_confirmacion(p_cita uuid)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, extensions
AS $$
DECLARE
  ci public.cita;
  v_token text;
BEGIN
  SELECT * INTO ci FROM public.cita WHERE id = p_cita;
  IF ci.id IS NULL OR NOT public.es_agenda_de(ci.medico_id) THEN RAISE EXCEPTION 'Cita no encontrada' USING ERRCODE = 'P0001'; END IF;
  IF ci.estado NOT IN ('agendada','confirmada') OR ci.inicio <= now() THEN
    RAISE EXCEPTION 'Solo se pide confirmación de citas próximas que no han empezado' USING ERRCODE = 'P0001';
  END IF;
  v_token := translate(rtrim(encode(gen_random_bytes(32), 'base64'), '='), '+/', '-_');
  UPDATE public.cita SET confirma_hash = encode(digest(v_token, 'sha256'), 'hex') WHERE id = ci.id;
  RETURN v_token;
END $$;

-- Lo que ve el paciente con su enlace (sin cuenta)
CREATE OR REPLACE FUNCTION public.ver_cita_paciente(p_token text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, extensions
AS $$
DECLARE ci public.cita;
BEGIN
  IF p_token IS NULL OR length(p_token) <> 43 OR p_token !~ '^[A-Za-z0-9_-]+$' THEN RETURN NULL; END IF;
  SELECT * INTO ci FROM public.cita WHERE confirma_hash = encode(digest(p_token, 'sha256'), 'hex');
  IF ci.id IS NULL THEN RETURN NULL; END IF;
  RETURN jsonb_build_object(
    'inicio', ci.inicio,
    'estado', ci.estado,
    'pasada', ci.inicio <= now(),
    'respuesta', ci.respuesta_paciente,
    'paciente', (SELECT p.nombre FROM public.paciente p WHERE p.id = ci.paciente_id),
    'medico', (SELECT jsonb_build_object('nombre', m.nombre || ' ' || m.apellidos, 'especialidad', m.especialidad,
                                         'consultorio', m.consultorio, 'direccion', m.direccion, 'telefono', m.telefono)
               FROM public.medico m WHERE m.id = ci.medico_id));
END $$;

-- El paciente confirma o cancela
CREATE OR REPLACE FUNCTION public.responder_cita(p_token text, p_respuesta text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, extensions
AS $$
DECLARE ci public.cita;
BEGIN
  IF p_respuesta NOT IN ('confirma','cancela') THEN RAISE EXCEPTION 'Respuesta no válida' USING ERRCODE = 'P0001'; END IF;
  IF p_token IS NULL OR length(p_token) <> 43 OR p_token !~ '^[A-Za-z0-9_-]+$' THEN RETURN NULL; END IF;
  SELECT * INTO ci FROM public.cita WHERE confirma_hash = encode(digest(p_token, 'sha256'), 'hex') FOR UPDATE;
  IF ci.id IS NULL THEN RETURN NULL; END IF;
  IF ci.estado IN ('agendada','confirmada') AND ci.inicio > now() THEN
    UPDATE public.cita
       SET estado = CASE WHEN p_respuesta = 'confirma' THEN 'confirmada' ELSE 'cancelada' END,
           motivo_cancelacion = CASE WHEN p_respuesta = 'cancela' THEN 'La canceló el paciente por WhatsApp' ELSE motivo_cancelacion END,
           respuesta_paciente = p_respuesta,
           respondio_en = now()
     WHERE id = ci.id;
  END IF;
  RETURN public.ver_cita_paciente(p_token);
END $$;

REVOKE ALL ON FUNCTION public.tg_exige_paciente_completo(), public.posibles_duplicados(uuid, text, text, text, text, uuid), public.pares_duplicados(),
  public.fusionar_pacientes(uuid, uuid), public.generar_confirmacion(uuid), public.ver_cita_paciente(text), public.responder_cita(text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.posibles_duplicados(uuid, text, text, text, text, uuid), public.pares_duplicados(),
  public.fusionar_pacientes(uuid, uuid), public.generar_confirmacion(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.ver_cita_paciente(text), public.responder_cita(text, text) TO anon, authenticated;

SELECT 'Agenda práctica (cita rápida, duplicados y confirmación por WhatsApp): listo' AS resultado;
