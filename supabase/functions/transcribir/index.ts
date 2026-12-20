// =====================================================================
// ARGIL Consultorio · Edge Function "transcribir" (dictado por voz)
// ---------------------------------------------------------------------
//  POST /transcribir  (desde el navegador, con la sesión del médico)
//    cuerpo: multipart con el campo "audio" (webm, mp4, m4a, ogg o wav)
//    respuesta: { texto: "..." }
//
//  Solo el médico (no la asistente) y con la prueba o la suscripción
//  vigente. El audio se manda a OpenAI para transcribirlo y no se guarda.
//
//  La llave de OpenAI y la de servicio de Supabase viven solo aquí, como
//  "Secrets" de la función. Nunca en la app, en Netlify ni en GitHub.
//  Secrets: OPENAI_API_KEY, APP_URL (ya existe, la usa también "stripe").
//  Opcional: OPENAI_MODELO (por omisión whisper-1).
//  Se despliega con "Verify JWT" APAGADO: el navegador primero pregunta
//  por CORS sin sesión; la sesión del médico se valida aquí mismo.
// =====================================================================

const OPENAI = (Deno.env.get('OPENAI_API_URL') ?? 'https://api.openai.com').replace(/\/+$/, '')
const SUPA = (Deno.env.get('SUPABASE_URL') ?? '').replace(/\/+$/, '')
const SERVICIO = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
const env = (k: string) => (Deno.env.get(k) ?? '').trim()

const MAX_BYTES = 15 * 1024 * 1024 // unos 10 minutos de audio comprimido
const TIPOS: Record<string, string> = { 'audio/webm': 'webm', 'audio/mp4': 'mp4', 'audio/m4a': 'm4a', 'audio/x-m4a': 'm4a', 'audio/aac': 'm4a', 'audio/ogg': 'ogg', 'audio/wav': 'wav', 'audio/mpeg': 'mp3' }

// Vocabulario que ayuda a reconocer términos clínicos
const PISTA =
  'Nota médica en español de México. Términos frecuentes: hipertensión arterial sistémica, diabetes mellitus tipo 2, ' +
  'HbA1c, metformina, losartán, enalapril, atorvastatina, glibenclamida, insulina glargina, paracetamol, ibuprofeno, ' +
  'amoxicilina, omeprazol, mmHg, mg/dL, IMC, TFG, ruidos cardiacos rítmicos, campos pulmonares bien ventilados, ' +
  'abdomen blando depresible, sin datos de irritación peritoneal, edema, cefalea, disuria, faringe hiperémica.'

function origenes() {
  const app = env('APP_URL').replace(/\/+$/, '')
  return [app, 'https://consultorio.argil.org', 'https://argil-consultorio.netlify.app', 'http://localhost:3000', 'http://127.0.0.1:3000'].filter(Boolean)
}
function cabecerasCors(req: Request): Record<string, string> {
  const origen = req.headers.get('Origin') ?? ''
  const permitido = origenes().includes(origen) || /^https:\/\/[a-z0-9-]+--argil-consultorio\.netlify\.app$/.test(origen)
  return {
    'Access-Control-Allow-Origin': permitido ? origen : origenes()[0] ?? '',
    'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    Vary: 'Origin',
  }
}
const json = (req: Request, estado: number, cuerpo: unknown) =>
  new Response(JSON.stringify(cuerpo), { status: estado, headers: { 'Content-Type': 'application/json', ...cabecerasCors(req) } })

const tokenDe = (req: Request) => (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '')

async function usuario(req: Request) {
  const token = tokenDe(req)
  if (!token) return null
  const r = await fetch(`${SUPA}/auth/v1/user`, { headers: { apikey: SERVICIO, Authorization: `Bearer ${token}` } })
  if (!r.ok) return null
  const u = await r.json()
  return u?.id ? (u as { id: string }) : null
}

async function supa(ruta: string) {
  const r = await fetch(`${SUPA}/rest/v1/${ruta}`, { headers: { apikey: SERVICIO, Authorization: `Bearer ${SERVICIO}` } })
  if (!r.ok) throw new Error(`Base de datos: ${await r.text()}`)
  return r.json()
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cabecerasCors(req) })
  if (req.method !== 'POST') return json(req, 405, { error: 'Método no permitido' })

  try {
    const u = await usuario(req)
    if (!u) return json(req, 401, { error: 'Tu sesión terminó. Vuelve a entrar.' })

    // Solo médicos (la asistente no escribe notas) y con acceso vigente
    const medico = await supa(`medico?id=eq.${u.id}&select=id`)
    if (!Array.isArray(medico) || medico.length === 0) return json(req, 403, { error: 'El dictado es solo para el médico.' })
    // acceso_vigente se consulta con la sesión del propio médico (así lo permite la base)
    const rv = await fetch(`${SUPA}/rest/v1/rpc/acceso_vigente`, {
      method: 'POST',
      headers: { apikey: SERVICIO, Authorization: `Bearer ${tokenDe(req)}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_medico: u.id }),
    })
    const vigente = rv.ok ? await rv.json() : false
    if (vigente !== true) return json(req, 402, { error: 'Tu prueba o suscripción no está vigente.' })

    if (!env('OPENAI_API_KEY')) return json(req, 500, { error: 'El dictado no está configurado todavía.' })

    const datos = await req.formData()
    const audio = datos.get('audio')
    if (!(audio instanceof File) || audio.size === 0) return json(req, 400, { error: 'No llegó el audio.' })
    if (audio.size > MAX_BYTES) return json(req, 413, { error: 'La grabación es muy larga. Dicta en partes más cortas.' })
    const tipo = (audio.type || 'audio/webm').split(';')[0].toLowerCase()
    const ext = TIPOS[tipo]
    if (!ext) return json(req, 415, { error: `Formato de audio no reconocido (${tipo}).` })

    const f = new FormData()
    f.append('file', new File([audio], `dictado.${ext}`, { type: tipo }))
    f.append('model', env('OPENAI_MODELO') || 'whisper-1')
    f.append('language', 'es')
    f.append('prompt', PISTA)
    f.append('response_format', 'json')

    const r = await fetch(`${OPENAI}/v1/audio/transcriptions`, { method: 'POST', headers: { Authorization: `Bearer ${env('OPENAI_API_KEY')}` }, body: f })
    const cuerpo = await r.json().catch(() => ({}))
    if (!r.ok) {
      console.error('OpenAI', r.status, JSON.stringify(cuerpo))
      const msg = r.status === 429 ? 'El servicio de dictado está saturado o sin saldo. Intenta en un momento.' : 'No se pudo transcribir el audio.'
      return json(req, 502, { error: msg })
    }
    return json(req, 200, { texto: String(cuerpo.text ?? '').trim() })
  } catch (e) {
    console.error(e)
    return json(req, 500, { error: 'Error al transcribir. Intenta de nuevo.' })
  }
})
