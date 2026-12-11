import { redirect } from 'next/navigation'
import { obtenerContexto } from '@/lib/contexto'

export const dynamic = 'force-dynamic'

export default async function Inicio() {
  const ctx = await obtenerContexto()
  redirect(ctx.medico ? '/agenda' : '/bienvenida')
}
