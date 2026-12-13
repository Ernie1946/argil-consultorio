'use server'

import { redirect } from 'next/navigation'
import { crearClienteServidor } from '@/lib/supabase/server'
import { exigirMedico } from '@/lib/contexto'

// Pide a la función "stripe" (en Supabase) la página de pago o del portal y manda al médico ahí
async function llamar(ruta: 'checkout' | 'portal', cuerpo: object) {
  await exigirMedico()
  const supabase = await crearClienteServidor()
  const { data } = await supabase.auth.getSession()
  const token = data.session?.access_token
  if (!token) redirect('/login')
  let url: string | undefined
  let error = 'No se pudo abrir Stripe. Intenta de nuevo en un momento.'
  try {
    const r = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/stripe/${ruta}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, apikey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, 'Content-Type': 'application/json' },
      body: JSON.stringify(cuerpo),
      cache: 'no-store',
    })
    const j = await r.json().catch(() => ({}))
    if (r.ok && typeof j.url === 'string' && j.url.startsWith('https://')) url = j.url
    else if (j.error) error = j.error
  } catch {}
  if (!url) redirect(`/suscripcion?error=${encodeURIComponent(error)}`)
  redirect(url)
}

export async function pagar(d: FormData) {
  await llamar('checkout', { plan: d.get('plan') === 'anual' ? 'anual' : 'mensual' })
}

export async function administrar() {
  await llamar('portal', {})
}
