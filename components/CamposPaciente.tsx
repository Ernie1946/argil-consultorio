import { claseCampo, claseEtiqueta } from '@/lib/estilos'
import type { Paciente } from '@/lib/consultorio'

// Campos de identificación del paciente (alta y edición)
// rapido: cita por teléfono, basta nombre y WhatsApp (lo demás se completa al llegar)
export function CamposPaciente({ p, completo = true, rapido = false }: { p?: Partial<Paciente> | null; completo?: boolean; rapido?: boolean }) {
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      <label className={claseEtiqueta}>
        Nombre(s)
        <input name="nombre" required defaultValue={p?.nombre ?? ''} className={claseCampo} />
      </label>
      <label className={claseEtiqueta}>
        {rapido ? 'Apellidos (se pueden completar al llegar)' : 'Apellidos'}
        <input name="apellidos" required={!rapido} defaultValue={p?.apellidos ?? ''} className={claseCampo} />
      </label>
      <label className={claseEtiqueta}>
        Sexo
        <select name="sexo" required={!rapido} defaultValue={p?.sexo ?? ''} className={claseCampo}>
          <option value="" disabled={!rapido}>
            {rapido ? 'Sin registrar' : 'Elige…'}
          </option>
          <option value="M">Mujer</option>
          <option value="H">Hombre</option>
        </select>
      </label>
      <label className={claseEtiqueta}>
        Fecha de nacimiento
        <input name="fecha_nacimiento" type="date" defaultValue={p?.fecha_nacimiento ?? ''} className={claseCampo} />
      </label>
      <label className={claseEtiqueta}>
        Teléfono (WhatsApp)
        <input name="telefono" inputMode="tel" required={rapido} defaultValue={p?.telefono ?? ''} className={claseCampo} />
      </label>
      {completo && (
        <>
          <label className={claseEtiqueta}>
            Correo
            <input name="correo" type="email" defaultValue={p?.correo ?? ''} className={claseCampo} />
          </label>
          <label className={claseEtiqueta}>
            CURP
            <input name="curp" maxLength={18} defaultValue={p?.curp ?? ''} className={`${claseCampo} uppercase`} />
          </label>
          <label className={claseEtiqueta}>
            Tipo de sangre
            <select name="tipo_sangre" defaultValue={p?.tipo_sangre ?? ''} className={claseCampo}>
              <option value="">No se sabe</option>
              {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </label>
          <label className={`${claseEtiqueta} sm:col-span-2`}>
            Alergias
            <input name="alergias" defaultValue={p?.alergias ?? ''} placeholder="Negadas / penicilina…" className={claseCampo} />
          </label>
          <label className={`${claseEtiqueta} sm:col-span-2`}>
            Dirección
            <input name="direccion" defaultValue={p?.direccion ?? ''} className={claseCampo} />
          </label>
          <label className={`${claseEtiqueta} sm:col-span-2`}>
            Notas administrativas (aseguradora, quién lo refiere…)
            <input name="notas_admin" defaultValue={p?.notas_admin ?? ''} className={claseCampo} />
          </label>
        </>
      )}
    </div>
  )
}
