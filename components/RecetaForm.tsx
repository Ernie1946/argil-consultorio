'use client'

import { useState } from 'react'
import { FormAccion, type Resultado } from '@/components/FormAccion'
import { Buscador } from '@/components/Buscador'
import { claseCampo, claseEtiqueta } from '@/lib/estilos'
import type { Medicamento } from '@/app/cita/[id]/acciones'

type Fila = { k: number; medicamento: string; aviso?: string }

// "Clorhidrato de Metformina 850 mg" → "850 mg": en la receta basta el genérico, la dosis y la forma
const DOSIS = /\d+(?:[.,]\d+)?\s*(?:mg|g|mcg|µg|UI|U|ml|mL|%)(?:\s*\/\s*\d*(?:[.,]\d+)?\s*(?:ml|mL|g|dosis|h))?/g
export const textoMedicamento = (m: Pick<Medicamento, 'generico' | 'concentracion' | 'forma'>) => {
  const dosis = (m.concentracion ?? '').match(DOSIS)?.map((x) => x.replace(/\s+/g, ' ').trim())
  const lp = /liberaci[oó]n prolongada/i.test(m.concentracion ?? '') ? 'liberación prolongada' : ''
  const forma = (m.forma ?? '').split(/\s+o\s+/i)[0].toLowerCase()
  return [m.generico, dosis?.length ? [...new Set(dosis)].join(' / ') : m.concentracion, forma, lp].filter(Boolean).join(' ')
}
const texto = textoMedicamento

// Receta: busca en el Cuadro Básico (CNIS) o escribe libre; cómo tomarlo y cantidad
export function RecetaForm({ accion, buscar, diagnostico }: { accion: (p: Resultado, d: FormData) => Promise<Resultado>; buscar: (q: string) => Promise<Medicamento[]>; diagnostico: string }) {
  const [filas, setFilas] = useState<Fila[]>([{ k: 1, medicamento: '' }])
  const agregar = (m?: Medicamento) =>
    setFilas((f) => {
      const nueva: Fila = {
        k: Math.max(0, ...f.map((x) => x.k)) + 1,
        medicamento: m ? texto(m) : '',
        aviso: m?.grupo_controlado ? `Controlado grupo ${m.grupo_controlado}: requiere receta especial con código de barras (COFEPRIS).` : m?.alto_riesgo ? 'Medicamento de alto riesgo: verifica dosis.' : undefined,
      }
      // si la única fila está vacía, se reemplaza
      return f.length === 1 && !f[0].medicamento && m ? [nueva] : [...f, nueva]
    })
  return (
    <FormAccion accion={accion} boton="Generar receta" className="space-y-2" alGuardar={() => setFilas([{ k: Date.now(), medicamento: '' }])}>
      <Buscador<Medicamento>
        etiqueta="Buscar en el Cuadro Básico"
        placeholder="Ej. metformina, losartán, paracetamol…"
        minimo={3}
        buscar={buscar}
        clave={(m) => m.clave}
        render={(m) => (
          <>
            <span className="font-medium">{m.generico}</span> {m.concentracion} · {m.forma}
            {m.via && <span className="text-slate-500"> · {m.via}</span>}
            {m.grupo_controlado && <span className="ml-1 rounded bg-red-100 px-1 text-xs text-red-800">Grupo {m.grupo_controlado}</span>}
            {m.alto_riesgo && <span className="ml-1 rounded bg-amber-100 px-1 text-xs text-amber-900">Alto riesgo</span>}
          </>
        )}
        alElegir={(m) => agregar(m)}
      />
      {filas.map((f, i) => (
        <div key={f.k} className="space-y-1 rounded-lg border border-slate-200 p-2">
          <div className="grid gap-2 sm:grid-cols-[2fr_3fr_1fr_auto] sm:items-end">
            <label className={claseEtiqueta}>
              Medicamento
              <input name="medicamento" defaultValue={f.medicamento} placeholder="Nombre, concentración y forma" className={claseCampo} />
            </label>
            <label className={claseEtiqueta}>
              Cómo tomarlo (dosis, vía, frecuencia, duración)
              <input name="indicacion" placeholder="1 tableta cada 12 h con alimentos por 30 días" className={claseCampo} />
            </label>
            <label className={claseEtiqueta}>
              Cantidad
              <input name="cantidad" placeholder="2 cajas" className={claseCampo} />
            </label>
            {filas.length > 1 && (
              <button type="button" onClick={() => setFilas((x) => x.filter((_, j) => j !== i))} className="pb-2 text-xs text-red-700 hover:underline">
                Quitar
              </button>
            )}
          </div>
          {f.aviso && <p className="text-xs font-medium text-red-700">{f.aviso}</p>}
        </div>
      ))}
      <button type="button" onClick={() => agregar()} className="text-sm text-sky-700 hover:underline">
        + Medicamento escrito a mano
      </button>
      <label className={claseEtiqueta}>
        Diagnóstico (sale en la receta)
        <input name="diagnostico" defaultValue={diagnostico} className={claseCampo} />
      </label>
      <label className={claseEtiqueta}>
        Indicaciones generales (dieta, cuidados, cuándo regresar)
        <textarea name="indicaciones" rows={2} className={claseCampo} />
      </label>
    </FormAccion>
  )
}
