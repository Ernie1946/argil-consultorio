import { FormAccion, type Resultado } from '@/components/FormAccion'
import { SIGNOS } from '@/lib/consultorio'
import { claseCampo } from '@/lib/estilos'

// Signos vitales y somatometría de la cita (los captura la asistente o el médico)
export function FormSignos({ id, signos, accion }: { id: string; signos: Record<string, string> | null; accion: (p: Resultado, d: FormData) => Promise<Resultado> }) {
  return (
    <FormAccion accion={accion} boton="Guardar signos" variante="secundario" className="space-y-2">
      <input type="hidden" name="id" value={id} />
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {SIGNOS.map(([k, t]) => (
          <label key={k} className="block text-xs font-medium text-slate-600">
            {t}
            <input name={k} defaultValue={signos?.[k] ?? ''} inputMode={k === 'ta' ? 'text' : 'decimal'} placeholder={k === 'ta' ? '120/80' : ''} className={claseCampo} />
          </label>
        ))}
      </div>
    </FormAccion>
  )
}
