-- =====================================================================
-- ARGIL Consultorio · 01 · Núcleo
-- ---------------------------------------------------------------------
--  · Cada médico se registra solo y es dueño de sus pacientes y su
--    expediente. Sus asistentes ven la agenda y los datos de contacto,
--    nunca las notas ni las recetas.
--  · Historia clínica la primera vez y nota de consulta después; se firman
--    con la contraseña recién escrita y ya no se cambian (NOM-004).
--  · Receta y orden de estudios con folio propio de cada médico.
--  · Toda tabla con RLS. Re-ejecutable. Supabase → SQL Editor → Run.
-- =====================================================================

CREATE EXTENSION IF NOT EXISTS pg_trgm WITH SCHEMA extensions;
CREATE EXTENSION IF NOT EXISTS unaccent WITH SCHEMA extensions;
CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;

-- ---------------------------------------------------------------------
-- 1. Médico y su equipo
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.medico (
  id                  uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  nombre              text NOT NULL,
  apellidos           text NOT NULL,
  especialidad        text NOT NULL DEFAULT 'Medicina general',
  cedula              text NOT NULL,
  cedula_especialidad text,
  universidad         text,
  consultorio         text NOT NULL,
  direccion           text NOT NULL,
  telefono            text,
  correo              text,
  duracion_min        smallint NOT NULL DEFAULT 30 CHECK (duracion_min BETWEEN 10 AND 180),
  horario             jsonb NOT NULL DEFAULT '{"1":"09:00-14:00,16:00-19:00","2":"09:00-14:00,16:00-19:00","3":"09:00-14:00,16:00-19:00","4":"09:00-14:00,16:00-19:00","5":"09:00-14:00,16:00-19:00"}'::jsonb,
  logo_path           text,
  prueba_hasta        date NOT NULL DEFAULT (now() + interval '30 days')::date,
  creado_en           timestamptz NOT NULL DEFAULT now(),
  actualizado_en      timestamptz NOT NULL DEFAULT now()
);

-- Asistentes: el médico registra el correo; cuando esa persona crea su
-- cuenta con ese correo, queda ligada sola.
CREATE TABLE IF NOT EXISTS public.equipo (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  medico_id    uuid NOT NULL REFERENCES public.medico(id) ON DELETE CASCADE,
  correo       text NOT NULL CHECK (correo = lower(btrim(correo)) AND correo LIKE '%@%'),
  nombre       text NOT NULL,
  usuario_id   uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  activo       boolean NOT NULL DEFAULT true,
  creado_en    timestamptz NOT NULL DEFAULT now(),
  vinculado_en timestamptz,
  UNIQUE (medico_id, correo)
);

-- ¿Trabaja la agenda de ese médico? (él mismo o su asistente activa)
CREATE OR REPLACE FUNCTION public.es_agenda_de(p_medico uuid)
RETURNS boolean
LANGUAGE sql STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
  SELECT p_medico = auth.uid()
      OR EXISTS (SELECT 1 FROM public.equipo e WHERE e.medico_id = p_medico AND e.usuario_id = auth.uid() AND e.activo)
$$;

-- ---------------------------------------------------------------------
-- 2. Pacientes, citas, notas, recetas y órdenes
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.paciente (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  medico_id        uuid NOT NULL REFERENCES public.medico(id) ON DELETE CASCADE,
  expediente       text NOT NULL,
  nombre           text NOT NULL,
  apellidos        text NOT NULL,
  sexo             text NOT NULL CHECK (sexo IN ('H','M')),
  fecha_nacimiento date CHECK (fecha_nacimiento BETWEEN '1900-01-01' AND now()::date),
  curp             text CHECK (curp IS NULL OR curp ~ '^[A-Z][AEIOUX][A-Z]{2}[0-9]{6}[HM][A-Z]{5}[0-9A-Z][0-9]$'),
  telefono         text,
  correo           text,
  direccion        text,
  alergias         text,
  tipo_sangre      text CHECK (tipo_sangre IS NULL OR tipo_sangre IN ('A+','A-','B+','B-','AB+','AB-','O+','O-')),
  notas_admin      text,
  activo           boolean NOT NULL DEFAULT true,
  busqueda         text GENERATED ALWAYS AS (lower(nombre || ' ' || apellidos || ' ' || expediente || ' ' || coalesce(curp, '') || ' ' || coalesce(telefono, ''))) STORED,
  creado_en        timestamptz NOT NULL DEFAULT now(),
  UNIQUE (medico_id, expediente)
);
CREATE INDEX IF NOT EXISTS paciente_busqueda_idx ON public.paciente USING gin (busqueda extensions.gin_trgm_ops);

CREATE TABLE IF NOT EXISTS public.cita (
  id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  medico_id          uuid NOT NULL REFERENCES public.medico(id) ON DELETE CASCADE,
  paciente_id        uuid NOT NULL REFERENCES public.paciente(id),
  inicio             timestamptz NOT NULL,
  fin                timestamptz NOT NULL,
  tipo               text NOT NULL DEFAULT 'subsecuente' CHECK (tipo IN ('primera','subsecuente')),
  motivo             text,
  estado             text NOT NULL DEFAULT 'agendada'
                     CHECK (estado IN ('agendada','confirmada','en_espera','en_consulta','atendida','cancelada','no_asistio')),
  signos             jsonb,
  llego_en           timestamptz,
  atendida_en        timestamptz,
  motivo_cancelacion text,
  creado_por         uuid REFERENCES auth.users(id),
  creado_en          timestamptz NOT NULL DEFAULT now(),
  CHECK (fin > inicio),
  CHECK (estado <> 'cancelada' OR motivo_cancelacion IS NOT NULL)
);
CREATE INDEX IF NOT EXISTS cita_medico_idx ON public.cita (medico_id, inicio);
CREATE INDEX IF NOT EXISTS cita_paciente_idx ON public.cita (paciente_id, inicio DESC);

CREATE TABLE IF NOT EXISTS public.nota (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  medico_id      uuid NOT NULL REFERENCES public.medico(id) ON DELETE CASCADE,
  paciente_id    uuid NOT NULL REFERENCES public.paciente(id),
  cita_id        uuid REFERENCES public.cita(id),
  tipo           text NOT NULL CHECK (tipo IN ('historia','consulta')),
  contenido      jsonb NOT NULL DEFAULT '{}'::jsonb,
  signos         jsonb,
  diagnosticos   jsonb NOT NULL DEFAULT '[]'::jsonb,
  estado         text NOT NULL DEFAULT 'borrador' CHECK (estado IN ('borrador','firmada')),
  firmada_en     timestamptz,
  hash_sha256    text,
  creado_en      timestamptz NOT NULL DEFAULT now(),
  actualizado_en timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS nota_paciente_idx ON public.nota (paciente_id, creado_en DESC);
CREATE UNIQUE INDEX IF NOT EXISTS nota_un_borrador ON public.nota (cita_id) WHERE estado = 'borrador' AND cita_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS public.receta (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  medico_id    uuid NOT NULL REFERENCES public.medico(id) ON DELETE CASCADE,
  folio        text NOT NULL,
  paciente_id  uuid NOT NULL REFERENCES public.paciente(id),
  cita_id      uuid REFERENCES public.cita(id),
  items        jsonb NOT NULL CHECK (jsonb_typeof(items) = 'array' AND jsonb_array_length(items) > 0),
  indicaciones text,
  diagnostico  text,
  peso_kg      numeric(5,1),
  talla_cm     numeric(5,1),
  creada_en    timestamptz NOT NULL DEFAULT now(),
  anulada_en   timestamptz,
  UNIQUE (medico_id, folio)
);

CREATE TABLE IF NOT EXISTS public.orden_estudio (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  medico_id    uuid NOT NULL REFERENCES public.medico(id) ON DELETE CASCADE,
  folio        text NOT NULL,
  paciente_id  uuid NOT NULL REFERENCES public.paciente(id),
  cita_id      uuid REFERENCES public.cita(id),
  estudios     jsonb NOT NULL CHECK (jsonb_typeof(estudios) = 'array' AND jsonb_array_length(estudios) > 0),
  diagnostico  text,
  indicaciones text,
  creada_en    timestamptz NOT NULL DEFAULT now(),
  anulada_en   timestamptz,
  UNIQUE (medico_id, folio)
);

-- Bitácora: quién hizo qué en el expediente (NOM-024 y LFPDPPP)
CREATE TABLE IF NOT EXISTS public.bitacora (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  medico_id   uuid NOT NULL,
  usuario_id  uuid,
  tabla       text NOT NULL,
  registro_id uuid,
  accion      text NOT NULL,
  detalle     jsonb,
  en          timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS bitacora_medico_idx ON public.bitacora (medico_id, en DESC);

-- ---------------------------------------------------------------------
-- 3. Catálogos (se llenan con los archivos 02 y 03)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.cie10 (
  codigo      text PRIMARY KEY,
  descripcion text NOT NULL,
  sexo        text CHECK (sexo IN ('H','M')),
  busqueda    text GENERATED ALWAYS AS (lower(codigo || ' ' || descripcion)) STORED
);
CREATE INDEX IF NOT EXISTS cie10_busqueda_idx ON public.cie10 USING gin (busqueda extensions.gin_trgm_ops);

CREATE TABLE IF NOT EXISTS public.medicamento (
  clave              text PRIMARY KEY,
  generico           text NOT NULL,
  forma              text,
  concentracion      text,
  presentacion       text,
  via                text,
  grupo_controlado   text CHECK (grupo_controlado IN ('I','II','III')),
  alto_riesgo        boolean NOT NULL DEFAULT false,
  grupo_terapeutico  text,
  busqueda           text GENERATED ALWAYS AS (lower(generico || ' ' || coalesce(concentracion, '') || ' ' || coalesce(forma, ''))) STORED
);
CREATE INDEX IF NOT EXISTS medicamento_busqueda_idx ON public.medicamento USING gin (busqueda extensions.gin_trgm_ops);

-- ---------------------------------------------------------------------
-- 4. Seguridad: RLS en todas las tablas
-- ---------------------------------------------------------------------
ALTER TABLE public.medico ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.equipo ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.paciente ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cita ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.nota ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.receta ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orden_estudio ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bitacora ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cie10 ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.medicamento ENABLE ROW LEVEL SECURITY;

DO $$
DECLARE p record;
BEGIN
  FOR p IN SELECT policyname, tablename FROM pg_policies WHERE schemaname = 'public' AND tablename IN
    ('medico','equipo','paciente','cita','nota','receta','orden_estudio','bitacora','cie10','medicamento') LOOP
    EXECUTE format('DROP POLICY %I ON public.%I', p.policyname, p.tablename);
  END LOOP;
END $$;

-- Médico: él mismo; su asistente lee su ficha (para el membrete y la agenda)
CREATE POLICY medico_lee ON public.medico FOR SELECT TO authenticated USING (public.es_agenda_de(id));
CREATE POLICY medico_crea ON public.medico FOR INSERT TO authenticated WITH CHECK (id = auth.uid());
CREATE POLICY medico_edita ON public.medico FOR UPDATE TO authenticated USING (id = auth.uid()) WITH CHECK (id = auth.uid());
-- Equipo: lo administra el médico; la asistente ve su propio renglón
CREATE POLICY equipo_lee ON public.equipo FOR SELECT TO authenticated USING (medico_id = auth.uid() OR usuario_id = auth.uid());
CREATE POLICY equipo_crea ON public.equipo FOR INSERT TO authenticated WITH CHECK (medico_id = auth.uid());
CREATE POLICY equipo_edita ON public.equipo FOR UPDATE TO authenticated USING (medico_id = auth.uid()) WITH CHECK (medico_id = auth.uid());
CREATE POLICY equipo_borra ON public.equipo FOR DELETE TO authenticated USING (medico_id = auth.uid() AND usuario_id IS NULL);
-- Pacientes y citas: médico y asistentes
CREATE POLICY paciente_lee ON public.paciente FOR SELECT TO authenticated USING (public.es_agenda_de(medico_id));
CREATE POLICY paciente_crea ON public.paciente FOR INSERT TO authenticated WITH CHECK (public.es_agenda_de(medico_id));
CREATE POLICY paciente_edita ON public.paciente FOR UPDATE TO authenticated USING (public.es_agenda_de(medico_id)) WITH CHECK (public.es_agenda_de(medico_id));
CREATE POLICY cita_lee ON public.cita FOR SELECT TO authenticated USING (public.es_agenda_de(medico_id));
CREATE POLICY cita_crea ON public.cita FOR INSERT TO authenticated WITH CHECK (public.es_agenda_de(medico_id));
CREATE POLICY cita_edita ON public.cita FOR UPDATE TO authenticated USING (public.es_agenda_de(medico_id)) WITH CHECK (public.es_agenda_de(medico_id));
-- Lo clínico: solo el médico. Se escribe con las funciones de abajo.
CREATE POLICY nota_lee ON public.nota FOR SELECT TO authenticated USING (medico_id = auth.uid());
CREATE POLICY receta_lee ON public.receta FOR SELECT TO authenticated USING (medico_id = auth.uid());
CREATE POLICY orden_lee ON public.orden_estudio FOR SELECT TO authenticated USING (medico_id = auth.uid());
CREATE POLICY bitacora_lee ON public.bitacora FOR SELECT TO authenticated USING (medico_id = auth.uid());
-- Catálogos: lectura para todos los que tienen sesión
CREATE POLICY cie10_lee ON public.cie10 FOR SELECT TO authenticated USING (true);
CREATE POLICY medicamento_lee ON public.medicamento FOR SELECT TO authenticated USING (true);

REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON public.medico, public.paciente, public.cita TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.equipo TO authenticated;
GRANT SELECT ON public.nota, public.receta, public.orden_estudio, public.bitacora, public.cie10, public.medicamento TO authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.nota, public.receta, public.orden_estudio, public.bitacora, public.cie10, public.medicamento FROM authenticated;

-- ---------------------------------------------------------------------
-- 5. Reglas que no se pueden saltar
-- ---------------------------------------------------------------------
-- La cita y el paciente deben ser del mismo médico; el médico no cambia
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
DROP TRIGGER IF EXISTS trg_cita_valida ON public.cita;
CREATE TRIGGER trg_cita_valida BEFORE INSERT OR UPDATE ON public.cita FOR EACH ROW EXECUTE FUNCTION public.tg_cita_valida();

-- Expediente consecutivo por médico, el médico de un paciente no cambia
CREATE OR REPLACE FUNCTION public.tg_paciente()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    PERFORM pg_advisory_xact_lock(hashtext('paciente:' || NEW.medico_id::text));
    NEW.expediente := 'P' || lpad((coalesce((SELECT max(substr(expediente, 2)::int) FROM public.paciente WHERE medico_id = NEW.medico_id AND expediente ~ '^P[0-9]+$'), 0) + 1)::text, 5, '0');
  ELSIF NEW.medico_id <> OLD.medico_id OR NEW.expediente <> OLD.expediente THEN
    RAISE EXCEPTION 'El expediente no se puede cambiar' USING ERRCODE = 'P0001';
  END IF;
  NEW.nombre := btrim(NEW.nombre);
  NEW.apellidos := btrim(NEW.apellidos);
  NEW.curp := nullif(upper(btrim(NEW.curp)), '');
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS trg_paciente ON public.paciente;
CREATE TRIGGER trg_paciente BEFORE INSERT OR UPDATE ON public.paciente FOR EACH ROW EXECUTE FUNCTION public.tg_paciente();

-- Bitácora de cambios de pacientes y citas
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
DROP TRIGGER IF EXISTS trg_bitacora ON public.paciente;
CREATE TRIGGER trg_bitacora AFTER INSERT OR UPDATE ON public.paciente FOR EACH ROW EXECUTE FUNCTION public.tg_bitacora();
DROP TRIGGER IF EXISTS trg_bitacora ON public.cita;
CREATE TRIGGER trg_bitacora AFTER INSERT OR UPDATE ON public.cita FOR EACH ROW EXECUTE FUNCTION public.tg_bitacora();

-- ---------------------------------------------------------------------
-- 6. Funciones
-- ---------------------------------------------------------------------
-- Quién soy: médico, asistente de quién, o nuevo. Liga a la asistente
-- invitada con su correo la primera vez que entra.
CREATE OR REPLACE FUNCTION public.mi_contexto()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  v_correo text := lower(coalesce(auth.jwt() ->> 'email', ''));
BEGIN
  IF auth.uid() IS NULL THEN RETURN NULL; END IF;
  UPDATE public.equipo SET usuario_id = auth.uid(), vinculado_en = now()
   WHERE correo = v_correo AND usuario_id IS NULL AND activo AND v_correo <> '';
  RETURN jsonb_build_object(
    'correo', v_correo,
    'es_medico', EXISTS (SELECT 1 FROM public.medico WHERE id = auth.uid()),
    'medicos', coalesce((SELECT jsonb_agg(jsonb_build_object('id', m.id, 'nombre', m.nombre || ' ' || m.apellidos, 'consultorio', m.consultorio) ORDER BY m.apellidos)
                           FROM public.equipo e JOIN public.medico m ON m.id = e.medico_id
                          WHERE e.usuario_id = auth.uid() AND e.activo), '[]'::jsonb));
END $$;

-- Firmar exige la contraseña escrita en los últimos 10 minutos
CREATE OR REPLACE FUNCTION public.exigir_firma_reciente()
RETURNS void
LANGUAGE plpgsql STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE v_ts numeric;
BEGIN
  SELECT max((x ->> 'timestamp')::numeric) INTO v_ts FROM jsonb_array_elements(coalesce(auth.jwt() -> 'amr', '[]'::jsonb)) x;
  IF v_ts IS NULL OR extract(epoch FROM now()) - v_ts > 600 THEN
    RAISE EXCEPTION 'Por seguridad, escribe tu contraseña para firmar' USING ERRCODE = 'P0001', HINT = 'reautenticar';
  END IF;
END $$;

-- Guardar el borrador de la nota de una cita (solo el médico)
CREATE OR REPLACE FUNCTION public.guardar_nota(p_cita uuid, p_tipo text, p_contenido jsonb, p_diagnosticos jsonb)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  c public.cita;
  v_id uuid;
BEGIN
  SELECT * INTO c FROM public.cita WHERE id = p_cita;
  IF c.id IS NULL OR c.medico_id <> auth.uid() THEN RAISE EXCEPTION 'Solo el médico de la cita escribe su nota' USING ERRCODE = 'P0001'; END IF;
  IF c.estado IN ('cancelada','no_asistio') THEN RAISE EXCEPTION 'La cita está cancelada' USING ERRCODE = 'P0001'; END IF;
  IF p_tipo NOT IN ('historia','consulta') THEN RAISE EXCEPTION 'Tipo de nota no válido' USING ERRCODE = 'P0001'; END IF;
  SELECT id INTO v_id FROM public.nota WHERE cita_id = p_cita AND estado = 'borrador';
  IF v_id IS NULL THEN
    INSERT INTO public.nota (medico_id, paciente_id, cita_id, tipo, contenido, diagnosticos, signos)
    VALUES (c.medico_id, c.paciente_id, c.id, p_tipo, coalesce(p_contenido, '{}'), coalesce(p_diagnosticos, '[]'), c.signos)
    RETURNING id INTO v_id;
  ELSE
    UPDATE public.nota SET tipo = p_tipo, contenido = coalesce(p_contenido, '{}'), diagnosticos = coalesce(p_diagnosticos, '[]'),
           signos = c.signos, actualizado_en = now() WHERE id = v_id;
  END IF;
  IF c.estado IN ('agendada','confirmada','en_espera') THEN UPDATE public.cita SET estado = 'en_consulta' WHERE id = c.id; END IF;
  RETURN v_id;
END $$;

-- Firmar: revisa lo obligatorio, sella con SHA-256 y cierra la cita
CREATE OR REPLACE FUNCTION public.firmar_nota(p_nota uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, extensions
AS $$
DECLARE
  n public.nota;
  v_falta text[] := '{}';
BEGIN
  SELECT * INTO n FROM public.nota WHERE id = p_nota FOR UPDATE;
  IF n.id IS NULL OR n.medico_id <> auth.uid() THEN RAISE EXCEPTION 'Nota no encontrada' USING ERRCODE = 'P0001'; END IF;
  IF n.estado = 'firmada' THEN RAISE EXCEPTION 'La nota ya está firmada' USING ERRCODE = 'P0001'; END IF;
  PERFORM public.exigir_firma_reciente();
  IF n.tipo = 'historia' THEN
    IF nullif(btrim(n.contenido ->> 'padecimiento'), '') IS NULL THEN v_falta := array_append(v_falta, 'motivo y padecimiento actual'); END IF;
    IF nullif(btrim(n.contenido ->> 'exploracion'), '') IS NULL THEN v_falta := array_append(v_falta, 'exploración física'); END IF;
  ELSE
    IF nullif(btrim(n.contenido ->> 'subjetivo'), '') IS NULL THEN v_falta := array_append(v_falta, 'motivo y evolución'); END IF;
  END IF;
  IF nullif(btrim(n.contenido ->> 'plan'), '') IS NULL THEN v_falta := array_append(v_falta, 'plan y tratamiento'); END IF;
  IF jsonb_array_length(n.diagnosticos) = 0 THEN v_falta := array_append(v_falta, 'al menos un diagnóstico'); END IF;
  IF cardinality(v_falta) > 0 THEN
    RAISE EXCEPTION 'Falta para firmar: %', array_to_string(v_falta, ', ') USING ERRCODE = 'P0001';
  END IF;
  UPDATE public.nota
     SET estado = 'firmada', firmada_en = now(),
         hash_sha256 = encode(digest(n.tipo || n.contenido::text || coalesce(n.signos::text, '') || n.diagnosticos::text || auth.uid()::text || now()::text, 'sha256'), 'hex')
   WHERE id = n.id;
  UPDATE public.cita SET estado = 'atendida', atendida_en = now() WHERE id = n.cita_id AND estado NOT IN ('atendida','cancelada','no_asistio');
  INSERT INTO public.bitacora (medico_id, usuario_id, tabla, registro_id, accion) VALUES (n.medico_id, auth.uid(), 'nota', n.id, 'firma');
END $$;

-- Receta: folio consecutivo del médico; pide fecha de nacimiento (farmacias)
CREATE OR REPLACE FUNCTION public.crear_receta(p_cita uuid, p_items jsonb, p_indicaciones text, p_diagnostico text)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  c public.cita;
  v_id uuid;
  v_n int;
BEGIN
  SELECT * INTO c FROM public.cita WHERE id = p_cita;
  IF c.id IS NULL OR c.medico_id <> auth.uid() THEN RAISE EXCEPTION 'Solo el médico de la cita hace la receta' USING ERRCODE = 'P0001'; END IF;
  IF c.estado IN ('cancelada','no_asistio') THEN RAISE EXCEPTION 'La cita está cancelada' USING ERRCODE = 'P0001'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.paciente WHERE id = c.paciente_id AND fecha_nacimiento IS NOT NULL) THEN
    RAISE EXCEPTION 'Captura la fecha de nacimiento del paciente: la receta la necesita' USING ERRCODE = 'P0001';
  END IF;
  IF jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) = 0 THEN RAISE EXCEPTION 'Agrega al menos un medicamento' USING ERRCODE = 'P0001'; END IF;
  IF EXISTS (SELECT 1 FROM jsonb_array_elements(p_items) x WHERE nullif(btrim(x ->> 'medicamento'), '') IS NULL OR nullif(btrim(x ->> 'indicacion'), '') IS NULL) THEN
    RAISE EXCEPTION 'Cada medicamento necesita su indicación (dosis, vía, frecuencia y duración)' USING ERRCODE = 'P0001';
  END IF;
  PERFORM pg_advisory_xact_lock(hashtext('receta:' || c.medico_id::text));
  SELECT count(*) + 1 INTO v_n FROM public.receta WHERE medico_id = c.medico_id;
  INSERT INTO public.receta (medico_id, folio, paciente_id, cita_id, items, indicaciones, diagnostico, peso_kg, talla_cm)
  VALUES (c.medico_id, 'R-' || lpad(v_n::text, 6, '0'), c.paciente_id, c.id, p_items, nullif(btrim(p_indicaciones), ''), nullif(btrim(p_diagnostico), ''),
          nullif(c.signos ->> 'peso_kg', '')::numeric, nullif(c.signos ->> 'talla_cm', '')::numeric)
  RETURNING id INTO v_id;
  INSERT INTO public.bitacora (medico_id, usuario_id, tabla, registro_id, accion) VALUES (c.medico_id, auth.uid(), 'receta', v_id, 'crea');
  RETURN v_id;
END $$;

-- Orden de estudios: folio consecutivo del médico
CREATE OR REPLACE FUNCTION public.crear_orden(p_cita uuid, p_estudios jsonb, p_diagnostico text, p_indicaciones text)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  c public.cita;
  v_id uuid;
  v_n int;
BEGIN
  SELECT * INTO c FROM public.cita WHERE id = p_cita;
  IF c.id IS NULL OR c.medico_id <> auth.uid() THEN RAISE EXCEPTION 'Solo el médico de la cita ordena estudios' USING ERRCODE = 'P0001'; END IF;
  IF c.estado IN ('cancelada','no_asistio') THEN RAISE EXCEPTION 'La cita está cancelada' USING ERRCODE = 'P0001'; END IF;
  IF jsonb_typeof(p_estudios) <> 'array' OR jsonb_array_length(p_estudios) = 0 THEN RAISE EXCEPTION 'Escoge al menos un estudio' USING ERRCODE = 'P0001'; END IF;
  PERFORM pg_advisory_xact_lock(hashtext('orden:' || c.medico_id::text));
  SELECT count(*) + 1 INTO v_n FROM public.orden_estudio WHERE medico_id = c.medico_id;
  INSERT INTO public.orden_estudio (medico_id, folio, paciente_id, cita_id, estudios, diagnostico, indicaciones)
  VALUES (c.medico_id, 'E-' || lpad(v_n::text, 6, '0'), c.paciente_id, c.id, p_estudios, nullif(btrim(p_diagnostico), ''), nullif(btrim(p_indicaciones), ''))
  RETURNING id INTO v_id;
  INSERT INTO public.bitacora (medico_id, usuario_id, tabla, registro_id, accion) VALUES (c.medico_id, auth.uid(), 'orden_estudio', v_id, 'crea');
  RETURN v_id;
END $$;

-- Anular una receta u orden (queda visible, tachada)
CREATE OR REPLACE FUNCTION public.anular_documento(p_tipo text, p_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
BEGIN
  IF p_tipo = 'receta' THEN
    UPDATE public.receta SET anulada_en = now() WHERE id = p_id AND medico_id = auth.uid() AND anulada_en IS NULL;
  ELSIF p_tipo = 'orden' THEN
    UPDATE public.orden_estudio SET anulada_en = now() WHERE id = p_id AND medico_id = auth.uid() AND anulada_en IS NULL;
  ELSE
    RAISE EXCEPTION 'Tipo no válido' USING ERRCODE = 'P0001';
  END IF;
  IF NOT FOUND THEN RAISE EXCEPTION 'Documento no encontrado o ya anulado' USING ERRCODE = 'P0001'; END IF;
  INSERT INTO public.bitacora (medico_id, usuario_id, tabla, registro_id, accion) VALUES (auth.uid(), auth.uid(), p_tipo, p_id, 'anula');
END $$;

-- Lectura del expediente por el médico (queda en bitácora)
CREATE OR REPLACE FUNCTION public.registrar_lectura(p_paciente uuid)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
  INSERT INTO public.bitacora (medico_id, usuario_id, tabla, registro_id, accion)
  SELECT medico_id, auth.uid(), 'paciente', id, 'lee_expediente' FROM public.paciente WHERE id = p_paciente AND medico_id = auth.uid()
$$;

-- Búsquedas en catálogos
CREATE OR REPLACE FUNCTION public.buscar_cie10(p_texto text)
RETURNS SETOF public.cie10
LANGUAGE sql STABLE
SET search_path = pg_catalog, public, extensions
AS $$
  SELECT * FROM public.cie10
   WHERE length(btrim(p_texto)) >= 2
     AND (codigo ILIKE btrim(p_texto) || '%' OR unaccent(busqueda) ILIKE '%' || unaccent(lower(btrim(p_texto))) || '%')
   ORDER BY (codigo ILIKE btrim(p_texto) || '%') DESC, length(codigo), codigo
   LIMIT 20
$$;

CREATE OR REPLACE FUNCTION public.buscar_medicamento(p_texto text)
RETURNS SETOF public.medicamento
LANGUAGE sql STABLE
SET search_path = pg_catalog, public, extensions
AS $$
  SELECT * FROM public.medicamento
   WHERE length(btrim(p_texto)) >= 3 AND unaccent(busqueda) ILIKE '%' || unaccent(lower(btrim(p_texto))) || '%'
   ORDER BY (unaccent(lower(generico)) LIKE unaccent(lower(btrim(p_texto))) || '%') DESC, generico, concentracion
   LIMIT 25
$$;

REVOKE ALL ON FUNCTION public.es_agenda_de(uuid), public.mi_contexto(), public.exigir_firma_reciente(),
  public.guardar_nota(uuid, text, jsonb, jsonb), public.firmar_nota(uuid), public.crear_receta(uuid, jsonb, text, text),
  public.crear_orden(uuid, jsonb, text, text), public.anular_documento(text, uuid), public.registrar_lectura(uuid),
  public.buscar_cie10(text), public.buscar_medicamento(text), public.tg_cita_valida(), public.tg_paciente(), public.tg_bitacora() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.es_agenda_de(uuid), public.mi_contexto(), public.guardar_nota(uuid, text, jsonb, jsonb),
  public.firmar_nota(uuid), public.crear_receta(uuid, jsonb, text, text), public.crear_orden(uuid, jsonb, text, text),
  public.anular_documento(text, uuid), public.registrar_lectura(uuid), public.buscar_cie10(text), public.buscar_medicamento(text) TO authenticated;

-- ---------------------------------------------------------------------
-- 7. Logos de los médicos (Storage privado, carpeta = id del médico)
-- ---------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('logos', 'logos', false, 1048576, ARRAY['image/png','image/jpeg','image/webp'])
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS logos_lee ON storage.objects;
DROP POLICY IF EXISTS logos_sube ON storage.objects;
DROP POLICY IF EXISTS logos_cambia ON storage.objects;
DROP POLICY IF EXISTS logos_borra ON storage.objects;
CREATE POLICY logos_lee ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'logos' AND public.es_agenda_de(((storage.foldername(name))[1])::uuid));
CREATE POLICY logos_sube ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'logos' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY logos_cambia ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'logos' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY logos_borra ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'logos' AND (storage.foldername(name))[1] = auth.uid()::text);

NOTIFY pgrst, 'reload schema';
