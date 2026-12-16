// =====================================================================
// ARGIL Consultorio · Edge Function "stripe"
// ---------------------------------------------------------------------
//  POST /stripe/checkout  (con la sesión del médico) → URL de pago de Stripe
//  POST /stripe/portal    (con la sesión del médico) → URL del portal de
//                          facturación (cambiar tarjeta, ver recibos, cancelar)
//  POST /stripe/webhook   (lo llama Stripe, firmado)  → actualiza la suscripción
//
//  La llave secreta de Stripe y la llave de servicio de Supabase viven
//  solo aquí, como "Secrets" de la función. Nunca en la app ni en Netlify.
//  Secrets: STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET, STRIPE_PRECIO_MENSUAL,
//           STRIPE_PRECIO_ANUAL, APP_URL (p. ej. https://consultorio.argil.org)
//  Se despliega con "Verify JWT" APAGADO (Stripe no manda sesión); la
//  sesión del médico se valida aquí mismo.
// =====================================================================

const STRIPE = (Deno.env.get('STRIPE_API_URL') ?? 'https://api.stripe.com').replace(/\/+$/, '')
const SUPA = (Deno.env.get('SUPABASE_URL') ?? '').replace(/\/+$/, '')
const SERVICIO = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''

// Los secretos se limpian de espacios y saltos de línea pegados por error
const env = (k: string) => (Deno.env.get(k) ?? '').trim()
const json = (estado: number, cuerpo: unknown) => new Response(JSON.stringify(cuerpo), { status: estado, headers: { 'Content-Type': 'application/json' } })

// ---------- Stripe (API REST con formularios, sin dependencias) ----------
function formulario(datos: Record<string, string | number | boolean | undefined>) {
  const f = new URLSearchParams()
  for (const [k, v] of Object.entries(datos)) if (v !== undefined) f.append(k, String(v))
  return f
}
async function stripe(metodo: 'GET' | 'POST', ruta: string, datos?: Record<string, string | number | boolean | undefined>) {
  const r = await fetch(`${STRIPE}/v1/${ruta}`, {
    method: metodo,
    headers: { Authorization: `Bearer ${env('STRIPE_SECRET_KEY')}`, 'Content-Type': 'application/x-www-form-urlencoded' },
    body: datos ? formulario(datos) : undefined,
  })
  const cuerpo = await r.json()
  if (!r.ok) throw new Error(cuerpo?.error?.message ?? `Stripe respondió ${r.status}`)
  return cuerpo
}

// ---------- Supabase con la llave de servicio ----------
async function supa(metodo: string, ruta: string, cuerpo?: unknown, extra: Record<string, string> = {}) {
  const r = await fetch(`${SUPA}/rest/v1/${ruta}`, {
    method: metodo,
    headers: { apikey: SERVICIO, Authorization: `Bearer ${SERVICIO}`, 'Content-Type': 'application/json', ...extra },
    body: cuerpo ? JSON.stringify(cuerpo) : undefined,
  })
  const texto = await r.text()
  if (!r.ok) throw new Error(`Base de datos: ${texto}`)
  return texto ? JSON.parse(texto) : null
}
const guardarSuscripcion = (fila: Record<string, unknown>) =>
  supa('POST', 'suscripcion?on_conflict=medico_id', { ...fila, actualizado_en: new Date().toISOString() }, { Prefer: 'resolution=merge-duplicates,return=minimal' })

// Usuario de la sesión (el token lo manda la app)
async function usuario(req: Request) {
  const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '')
  if (!token) return null
  const r = await fetch(`${SUPA}/auth/v1/user`, { headers: { apikey: SERVICIO, Authorization: `Bearer ${token}` } })
  if (!r.ok) return null
  const u = await r.json()
  return u?.id ? (u as { id: string; email: string }) : null
}

// ---------- Firma del webhook (HMAC-SHA256, tolerancia 5 min) ----------
async function firmaValida(cuerpo: string, encabezado: string | null) {
  const secreto = env('STRIPE_WEBHOOK_SECRET')
  if (!encabezado || !secreto) return false
  const partes = Object.fromEntries(encabezado.split(',').map((p) => p.split('=') as [string, string]))
  const t = Number(partes.t)
  if (!t || Math.abs(Date.now() / 1000 - t) > 300) return false
  const firmas = encabezado.split(',').filter((p) => p.startsWith('v1=')).map((p) => p.slice(3))
  const llave = await crypto.subtle.importKey('raw', new TextEncoder().encode(secreto), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  const mac = new Uint8Array(await crypto.subtle.sign('HMAC', llave, new TextEncoder().encode(`${t}.${cuerpo}`)))
  const esperado = [...mac].map((b) => b.toString(16).padStart(2, '0')).join('')
  return firmas.some((f) => f.length === esperado.length && [...f].reduce((d, c, i) => d | (c.charCodeAt(0) ^ esperado.charCodeAt(i)), 0) === 0)
}

const appUrl = () => env('APP_URL').replace(/\/+$/, '')

Deno.serve(async (req) => {
  const ruta = new URL(req.url).pathname.replace(/\/+$/, '')
  if (req.method !== 'POST') return json(405, { error: 'Método no permitido' })
  try {
    // ------------------------------ Webhook ------------------------------
    if (ruta.endsWith('/webhook')) {
      const cuerpo = await req.text()
      if (!(await firmaValida(cuerpo, req.headers.get('Stripe-Signature')))) return json(400, { error: 'Firma no válida' })
      const evento = JSON.parse(cuerpo)
      if (['customer.subscription.created', 'customer.subscription.updated', 'customer.subscription.deleted'].includes(evento.type)) {
        const s = evento.data.object
        let medico: string | undefined = s.metadata?.medico_id
        if (!medico) {
          const filas = await supa('GET', `suscripcion?select=medico_id&stripe_cliente=eq.${encodeURIComponent(s.customer)}`)
          medico = filas?.[0]?.medico_id
        }
        if (!medico) return json(200, { recibido: true, nota: 'Cliente desconocido' })
        const item = s.items?.data?.[0]
        const precio = item?.price?.id
        const fin = item?.current_period_end ?? s.current_period_end
        await guardarSuscripcion({
          medico_id: medico,
          stripe_cliente: s.customer,
          stripe_suscripcion: s.id,
          estado: evento.type === 'customer.subscription.deleted' ? 'canceled' : s.status,
          plan: precio === env('STRIPE_PRECIO_ANUAL') ? 'anual' : precio === env('STRIPE_PRECIO_MENSUAL') ? 'mensual' : null,
          periodo_fin: fin ? new Date(fin * 1000).toISOString() : null,
          cancelar_al_final: !!s.cancel_at_period_end,
        })
      }
      return json(200, { recibido: true })
    }

    // ------------------------ Checkout y portal ------------------------
    const u = await usuario(req)
    if (!u) return json(401, { error: 'Inicia sesión de nuevo' })
    const medicos = await supa('GET', `medico?select=id,nombre,apellidos,prueba_hasta&id=eq.${u.id}`)
    const m = medicos?.[0]
    if (!m) return json(403, { error: 'Solo el médico titular administra la suscripción' })
    const filas = await supa('GET', `suscripcion?select=*&medico_id=eq.${u.id}`)
    const actual = filas?.[0]
    const base = appUrl()
    if (!base) return json(500, { error: 'Falta configurar APP_URL en la función' })

    if (ruta.endsWith('/checkout')) {
      const { plan } = await req.json().catch(() => ({}))
      const precio = plan === 'anual' ? env('STRIPE_PRECIO_ANUAL') : plan === 'mensual' ? env('STRIPE_PRECIO_MENSUAL') : undefined
      if (!precio) return json(400, { error: 'Elige el plan mensual o anual' })
      if (actual && ['active', 'trialing', 'past_due'].includes(actual.estado)) return json(409, { error: 'Ya tienes una suscripción activa. Usa «Administrar pago».' })
      let cliente = actual?.stripe_cliente as string | undefined
      if (!cliente) {
        const c = await stripe('POST', 'customers', { email: u.email, name: `${m.nombre} ${m.apellidos}`, 'metadata[medico_id]': m.id, 'preferred_locales[0]': 'es' })
        cliente = c.id as string
        await guardarSuscripcion({ medico_id: m.id, stripe_cliente: cliente, estado: actual?.estado ?? 'sin_suscripcion' })
      }
      // Si aún le quedan días de prueba, el primer cobro se hace al terminar la prueba
      const finPrueba = Math.floor(new Date(`${m.prueba_hasta}T23:59:00-06:00`).getTime() / 1000)
      const sesion = await stripe('POST', 'checkout/sessions', {
        mode: 'subscription',
        customer: cliente,
        'line_items[0][price]': precio,
        'line_items[0][quantity]': 1,
        client_reference_id: m.id,
        'subscription_data[metadata][medico_id]': m.id,
        'subscription_data[trial_end]': finPrueba > Date.now() / 1000 + 2 * 86400 ? finPrueba : undefined,
        locale: 'es',
        allow_promotion_codes: true,
        success_url: `${base}/suscripcion?listo=1`,
        cancel_url: `${base}/suscripcion`,
      })
      return json(200, { url: sesion.url })
    }

    if (ruta.endsWith('/portal')) {
      if (!actual?.stripe_cliente) return json(400, { error: 'Todavía no tienes suscripción' })
      const p = await stripe('POST', 'billing_portal/sessions', { customer: actual.stripe_cliente, return_url: `${base}/suscripcion`, locale: 'es' })
      return json(200, { url: p.url })
    }
    return json(404, { error: 'Ruta no encontrada' })
  } catch (e) {
    return json(500, { error: (e as Error).message })
  }
})
