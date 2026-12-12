'use client'

import { startTransition, useActionState, useRef, useState } from 'react'
import { crearClienteNavegador } from '@/lib/supabase/client'
import { ANALITOS, ldlFriedewald } from '@/lib/clinica'
import { claseCampo, claseEtiqueta } from '@/lib/estilos'
import type { EstadoResultado } from '@/app/pacientes/[id]/resultados/acciones'

type Inicial = { id: string; fecha: string; estudio: string; valores: Record<string, number | undefined>; interpretacion: string | null; orden_id: string | null; archivo_nombre: string | null }
type Orden = { id: string; folio: string; estudios: { nombre: string }[] }

// Las fotos del celular se reducen antes de subir (máx. 2000 px, JPEG)
async function preparar(archivo: File): Promise<File> {
  if (!archivo.type.startsWith('image/') || archivo.size < 1.5 * 1024 * 1024) return archivo
  const img = await createImageBitmap(archivo)
  const k = Math.min(1, 2000 / Math.max(img.width, img.height))
  const c = document.createElement('canvas')
  c.width = Math.round(img.width * k)
  c.height = Math.round(img.height * k)
  c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height)
  const blob = await new Promise<Blob | null>((r) => c.toBlob(r, 'image/jpeg', 0.85))
  return blob ? new File([blob], archivo.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' }) : archivo
}

export function ResultadoForm({
  accion,
  medicoId,
  pacienteId,
  hoy,
  ordenes,
  inicial,
}: {
  accion: (p: EstadoResultado, d: FormData) => Promise<EstadoResultado>
  medicoId: string
  pacienteId: string
  hoy: string
  ordenes: Orden[]
  inicial?: Inicial
}) {
  const [subiendo, setSubiendo] = useState(false)
  const [errorArchivo, setErrorArchivo] = useState<string | null>(null)
  const [estudio, setEstudio] = useState(inicial?.estudio ?? '')
  const [v, setV] = useState<Record<string, string>>(() => Object.fromEntries(Object.entries(inicial?.valores ?? {}).map(([k, x]) => [k, String(x)])))
  const form = useRef<HTMLFormElement>(null)
  const [estado, ejecutar, pendiente] = useActionState(async (previo: EstadoResultado, datos: FormData) => {
    const r = await accion(previo, datos)
    if (r?.ok && !inicial) {
      form.current?.reset()
      setEstudio('')
      setV({})
    }
    return r
  }, null)

  const ldl = !v.ldl ? ldlFriedewald({ colesterol: Number(v.colesterol), hdl: Number(v.hdl), trigliceridos: Number(v.trigliceridos) }) : null

  async function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setErrorArchivo(null)
    const fd = new FormData(e.currentTarget)
    const archivo = fd.get('archivo')
    fd.delete('archivo')
    if (archivo instanceof File && archivo.size > 0) {
      if (!['application/pdf', 'image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif'].includes(archivo.type)) return setErrorArchivo('El archivo debe ser PDF o foto (JPG, PNG).')
      setSubiendo(true)
      try {
        const listo = archivo.type.includes('hei') ? archivo : await preparar(archivo)
        if (listo.type.includes('hei')) throw new Error('Las fotos HEIC no se pueden ver en todos los equipos. Toma la foto desde la cámara del navegador o conviértela a JPG.')
        if (listo.size > 10 * 1024 * 1024) throw new Error('El archivo pesa más de 10 MB.')
        const ext = listo.type === 'application/pdf' ? 'pdf' : listo.type.split('/')[1]
        const ruta = `${medicoId}/${pacienteId}/${crypto.randomUUID()}.${ext}`
        const { error } = await crearClienteNavegador().storage.from('resultados').upload(ruta, listo, { contentType: listo.type })
        if (error) throw new Error(`No se pudo subir el archivo: ${error.message}`)
        fd.set('archivo_path', ruta)
        fd.set('archivo_nombre', archivo.name)
        fd.set('archivo_tipo', listo.type)
      } catch (err) {
        setSubiendo(false)
        return setErrorArchivo((err as Error).message)
      }
      setSubiendo(false)
    }
    startTransition(() => ejecutar(fd))
  }

  const ocupado = subiendo || pendiente
  return (
    <form ref={form} onSubmit={enviar} className="space-y-3">
      {inicial && <input type="hidden" name="id" value={inicial.id} />}
      <div className="grid gap-2 sm:grid-cols-[10rem_1fr_12rem]">
        <label className={claseEtiqueta}>
          Fecha del estudio
          <input type="date" name="fecha" required max={hoy} defaultValue={inicial?.fecha ?? hoy} className={claseCampo} />
        </label>
        <label className={claseEtiqueta}>
          Estudio
          <input name="estudio" required value={estudio} onChange={(e) => setEstudio(e.target.value)} list="estudios-frecuentes" placeholder="Química sanguínea, perfil de lípidos…" className={claseCampo} />
          <datalist id="estudios-frecuentes">
            {['Química sanguínea', 'Perfil de lípidos', 'Hemoglobina glucosilada (HbA1c)', 'Biometría hemática', 'Examen general de orina', 'Pruebas de función hepática', 'Perfil tiroideo', 'Microalbuminuria', 'Electrolitos séricos', 'Radiografía de tórax', 'Ultrasonido', 'Electrocardiograma'].map((x) => (
              <option key={x} value={x} />
            ))}
          </datalist>
        </label>
        <label className={claseEtiqueta}>
          De la orden
          <select
            name="orden_id"
            defaultValue={inicial?.orden_id ?? ''}
            onChange={(e) => {
              const o = ordenes.find((x) => x.id === e.target.value)
              if (o && !estudio) setEstudio(o.estudios.map((x) => x.nombre).join(', ').slice(0, 300))
            }}
            className={claseCampo}
          >
            <option value="">Ninguna</option>
            {ordenes.map((o) => (
              <option key={o.id} value={o.id}>
                {o.folio} · {o.estudios.map((x) => x.nombre).join(', ').slice(0, 40)}
              </option>
            ))}
          </select>
        </label>
      </div>
      <label className={claseEtiqueta}>
        {inicial?.archivo_nombre ? `Cambiar archivo (actual: ${inicial.archivo_nombre})` : 'Archivo del laboratorio: PDF o foto (opcional, máx. 10 MB)'}
        <input type="file" name="archivo" accept="application/pdf,image/jpeg,image/png,image/webp" className="mt-1 block w-full text-sm" />
      </label>
      <fieldset className="rounded-lg border border-slate-200 p-3">
        <legend className="px-1 text-sm font-semibold text-slate-800">Valores clave (los que vengan; alimentan las gráficas de control)</legend>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {ANALITOS.map((a) => (
            <label key={a.clave} className="block text-xs font-medium text-slate-600">
              {a.nombre} <span className="font-normal text-slate-400">({a.unidad})</span>
              <input
                name={`v_${a.clave}`}
                inputMode="decimal"
                value={v[a.clave] ?? ''}
                onChange={(e) => setV((x) => ({ ...x, [a.clave]: e.target.value }))}
                placeholder={a.clave === 'ldl' && ldl ? `${ldl} (calculado)` : a.clave === 'tfg' ? 'se calcula' : ''}
                className={claseCampo}
              />
            </label>
          ))}
        </div>
        <p className="mt-2 text-xs text-slate-500">Si no anotas LDL se calcula con Friedewald (triglicéridos menores de 400); la TFG se calcula con la creatinina (CKD-EPI 2021).</p>
      </fieldset>
      <label className={claseEtiqueta}>
        Interpretación para el paciente (la verá si compartes el resultado)
        <textarea name="interpretacion" rows={2} defaultValue={inicial?.interpretacion ?? ''} placeholder="Ej. Su azúcar sigue alta; ajustamos el tratamiento en la consulta." className={claseCampo} />
      </label>
      {(errorArchivo || estado) && (
        <p role={errorArchivo || estado?.error ? 'alert' : 'status'} className={`text-sm ${errorArchivo || estado?.error ? 'text-red-700' : 'text-emerald-800'}`}>
          {errorArchivo ?? estado?.error ?? estado?.ok}
        </p>
      )}
      <button disabled={ocupado} className="rounded-lg bg-sky-700 px-4 py-2 text-sm font-medium text-white hover:bg-sky-800 disabled:opacity-50">
        {subiendo ? 'Subiendo archivo…' : pendiente ? 'Guardando…' : inicial ? 'Guardar corrección' : 'Guardar resultado'}
      </button>
    </form>
  )
}
