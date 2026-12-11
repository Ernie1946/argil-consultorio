import { FormAccion, type Resultado } from '@/components/FormAccion'
import { ESTUDIOS_COMUNES } from '@/lib/consultorio'
import { claseCampo, claseEtiqueta } from '@/lib/estilos'

const GRUPOS = { laboratorio: 'Laboratorio', imagen: 'Imagen', gabinete: 'Gabinete' } as const

// Orden de estudios impresa: marcar los comunes o escribir otros
export function OrdenForm({ accion, diagnostico }: { accion: (p: Resultado, d: FormData) => Promise<Resultado>; diagnostico: string }) {
  return (
    <FormAccion accion={accion} boton="Generar orden" className="space-y-3">
      {(Object.keys(GRUPOS) as (keyof typeof GRUPOS)[]).map((g) => (
        <fieldset key={g}>
          <legend className="text-sm font-medium text-slate-700">{GRUPOS[g]}</legend>
          <div className="mt-1 grid gap-1 sm:grid-cols-2">
            {ESTUDIOS_COMUNES.filter((e) => e.tipo === g).map((e) => (
              <label key={e.nombre} className="flex items-start gap-2 text-sm">
                <input type="checkbox" name="estudio" value={e.nombre} className="mt-1" />
                {e.nombre}
              </label>
            ))}
          </div>
        </fieldset>
      ))}
      <label className={claseEtiqueta}>
        Otros estudios (uno por renglón)
        <textarea name="otros" rows={2} placeholder="Ultrasonido de tiroides&#10;Vitamina D" className={claseCampo} />
      </label>
      <div className="grid gap-2 sm:grid-cols-2">
        <label className={claseEtiqueta}>
          Diagnóstico o sospecha
          <input name="diagnostico" defaultValue={diagnostico} className={claseCampo} />
        </label>
        <label className={claseEtiqueta}>
          Preparación / indicaciones
          <input name="indicaciones" placeholder="Ayuno de 8 horas" className={claseCampo} />
        </label>
      </div>
    </FormAccion>
  )
}
