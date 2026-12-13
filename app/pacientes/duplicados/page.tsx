import Link from 'next/link'
import { exigirMedico } from '@/lib/contexto'
import { crearClienteServidor } from '@/lib/supabase/server'
import { Encabezado, Pagina } from '@/components/Encabezado'
import { FormConfirmar } from '@/components/FormConfirmar'
import { fusionar } from '../acciones'
import { textoSexo, type Paciente } from '@/lib/consultorio'
import { edad, fecha } from '@/lib/formato'
import { claseTarjeta } from '@/lib/estilos'

export const dynamic = 'force-dynamic'

export default async function Duplicados({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const ctx = await exigirMedico()
  const { error } = await searchParams
  const supabase = await crearClienteServidor()
  const { data: pares } = await supabase.rpc('pares_duplicados')
  const lista = (pares ?? []) as { a: string; b: string; motivo: string }[]
  const ids = [...new Set(lista.flatMap((x) => [x.a, x.b]))]
  const [{ data: ps }, { data: cs }, { data: ns }] = ids.length
    ? await Promise.all([
        supabase.from('paciente').select('*').in('id', ids),
        supabase.from('cita').select('paciente_id').in('paciente_id', ids),
        supabase.from('nota').select('paciente_id').in('paciente_id', ids).eq('estado', 'firmada'),
      ])
    : [{ data: [] }, { data: [] }, { data: [] }]
  const pac = new Map(((ps ?? []) as Paciente[]).map((p) => [p.id, p]))
  const cuenta = (rows: { paciente_id: string }[] | null, id: string) => (rows ?? []).filter((r) => r.paciente_id === id).length

  const Ficha = ({ p, nombreRadio, marcado }: { p: Paciente; nombreRadio: string; marcado: boolean }) => (
    <label className="block cursor-pointer space-y-1 rounded-lg border border-slate-200 p-3 text-sm has-checked:border-sky-600 has-checked:bg-sky-50">
      <span className="flex items-center gap-2">
        <input type="radio" name={nombreRadio} value={p.id} defaultChecked={marcado} />
        <span className="font-semibold">
          {p.nombre} {p.apellidos}
        </span>
        <span className="font-mono text-xs text-slate-500">{p.expediente}</span>
      </span>
      <span className="block text-xs text-slate-600">
        {textoSexo(p.sexo)} · {p.fecha_nacimiento ? `${edad(p.fecha_nacimiento)} años (${fecha(p.fecha_nacimiento)})` : 'sin fecha de nacimiento'}
        {p.telefono && ` · ${p.telefono}`}
        {p.curp && ` · ${p.curp}`}
      </span>
      <span className="block text-xs text-slate-600">
        {cuenta(cs, p.id)} citas · {cuenta(ns, p.id)} notas firmadas · registrado el {fecha(p.creado_en)}
      </span>
      <Link href={`/pacientes/${p.id}`} className="text-xs text-sky-700 hover:underline">
        Ver expediente
      </Link>
    </label>
  )

  return (
    <>
      <Encabezado ctx={ctx} activo="pacientes" />
      <Pagina>
        <div className="flex items-center gap-2">
          <h1 className="text-2xl font-semibold">Posibles duplicados</h1>
          <Link href="/pacientes" className="ml-auto text-sm text-sky-700 hover:underline">
            ← Pacientes
          </Link>
        </div>
        <p className="text-sm text-slate-600">
          Pacientes con la misma CURP, el mismo nombre, o el mismo teléfono y un nombre parecido. Al fusionar, todo (citas, notas, recetas, órdenes, resultados y vacunas) pasa al
          expediente que elijas conservar, y los datos que le falten se toman del otro. El otro queda inactivo, sin borrarse.
        </p>
        {error && (
          <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        )}
        {lista.length === 0 && <p className={`${claseTarjeta} text-sm text-slate-500`}>No encontramos expedientes duplicados.</p>}
        {lista.map((x) => {
          const a = pac.get(x.a)
          const b = pac.get(x.b)
          if (!a || !b) return null
          return (
            <section key={`${x.a}-${x.b}`} className={`${claseTarjeta} space-y-3`} data-par>
              <p className="text-sm font-medium text-amber-800">Coinciden: {x.motivo}. ¿Cuál expediente conservas?</p>
              <FormConfirmar
                accion={fusionar}
                mensaje={`Se fusionarán ${a.expediente} y ${b.expediente} en uno solo. Esta acción no se puede deshacer. ¿Continuar?`}
                className="space-y-3"
              >
                <input type="hidden" name="a" value={a.id} />
                <input type="hidden" name="b" value={b.id} />
                <div className="grid gap-3 md:grid-cols-2">
                  <Ficha p={a} nombreRadio="conservar" marcado />
                  <Ficha p={b} nombreRadio="conservar" marcado={false} />
                </div>
                <button className="rounded-lg bg-sky-700 px-4 py-2 text-sm font-medium text-white hover:bg-sky-800">Fusionar en el expediente elegido</button>
              </FormConfirmar>
            </section>
          )
        })}
      </Pagina>
    </>
  )
}
