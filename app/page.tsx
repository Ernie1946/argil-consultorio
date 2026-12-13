import { redirect } from 'next/navigation'
import type { Metadata } from 'next'
import { crearClienteServidor } from '@/lib/supabase/server'
import { obtenerContexto } from '@/lib/contexto'
import { Landing } from '@/components/Landing'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = {
  title: 'ARGIL Consultorio · Expediente clínico y agenda para consultorios',
  description: 'Agenda con confirmación por WhatsApp, expediente conforme a la NOM-004, recetas con el Cuadro Básico y control de pacientes crónicos. 30 días gratis.',
}

// Sin sesión: página de presentación. Con sesión: a su agenda (o a dar de alta su consultorio).
export default async function Inicio() {
  const supabase = await crearClienteServidor()
  const { data } = await supabase.auth.getUser()
  if (!data.user) return <Landing />
  const ctx = await obtenerContexto()
  redirect(ctx.medico ? '/agenda' : '/bienvenida')
}
