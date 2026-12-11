import { FormAccion, type Resultado } from '@/components/FormAccion'
import { claseCampo, claseEtiqueta } from '@/lib/estilos'
import type { Medico } from '@/lib/consultorio'

export const ESPECIALIDADES = [
  'Medicina general',
  'Medicina familiar',
  'Medicina interna',
  'Pediatría',
  'Ginecología y obstetricia',
  'Cardiología',
  'Endocrinología',
  'Gastroenterología',
  'Neumología',
  'Neurología',
  'Neurocirugía',
  'Ortopedia y traumatología',
  'Cirugía general',
  'Urología',
  'Dermatología',
  'Oftalmología',
  'Otorrinolaringología',
  'Psiquiatría',
  'Reumatología',
  'Nefrología',
  'Geriatría',
  'Anestesiología',
  'Medicina del deporte',
]

// Datos del médico y del consultorio (salen en el membrete de recetas y órdenes)
export function DatosMedico({ m, accion, boton }: { m: Partial<Medico> | null; accion: (p: Resultado, d: FormData) => Promise<Resultado>; boton: string }) {
  const campo = (name: string, texto: string, valor?: string | null, extra: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <label className={claseEtiqueta}>
      {texto}
      <input name={name} defaultValue={valor ?? ''} className={claseCampo} {...extra} />
    </label>
  )
  return (
    <FormAccion accion={accion} boton={boton} className="grid gap-3 sm:grid-cols-2">
      {campo('nombre', 'Nombre(s)', m?.nombre, { required: true })}
      {campo('apellidos', 'Apellidos', m?.apellidos, { required: true })}
      <label className={claseEtiqueta}>
        Especialidad
        <input name="especialidad" list="especialidades" defaultValue={m?.especialidad ?? 'Medicina general'} className={claseCampo} />
        <datalist id="especialidades">
          {ESPECIALIDADES.map((e) => (
            <option key={e} value={e} />
          ))}
        </datalist>
      </label>
      {campo('universidad', 'Universidad que expidió el título', m?.universidad)}
      {campo('cedula', 'Cédula profesional', m?.cedula, { required: true, inputMode: 'numeric', pattern: '\\d{7,8}' })}
      {campo('cedula_especialidad', 'Cédula de especialidad (si aplica)', m?.cedula_especialidad, { inputMode: 'numeric', pattern: '\\d{7,8}' })}
      {campo('consultorio', 'Nombre del consultorio', m?.consultorio, { required: true, placeholder: 'Consultorio 214, Torre Médica Norte' })}
      {campo('telefono', 'Teléfono del consultorio', m?.telefono, { inputMode: 'tel' })}
      <div className="sm:col-span-2">{campo('direccion', 'Dirección completa', m?.direccion, { required: true })}</div>
      {campo('correo_publico', 'Correo para pacientes (opcional)', m?.correo, { type: 'email' })}
    </FormAccion>
  )
}
