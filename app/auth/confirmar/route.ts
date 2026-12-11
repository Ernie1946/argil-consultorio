import { NextResponse, type NextRequest } from 'next/server'
import { crearClienteServidor } from '@/lib/supabase/server'

// Enlaces de los correos (confirmar cuenta y recuperar contraseña).
// Acepta los dos formatos de Supabase: ?code= y ?token_hash=&type=
export async function GET(request: NextRequest) {
  const p = request.nextUrl.searchParams
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host') ?? request.nextUrl.host
  const proto = request.headers.get('x-forwarded-proto') ?? request.nextUrl.protocol.replace(':', '')
  const ir = (ruta: string) => NextResponse.redirect(new URL(ruta, `${proto}://${host}`))
  const tipo = p.get('type')
  const siguiente = p.get('siguiente')?.startsWith('/') ? p.get('siguiente')! : tipo === 'recovery' ? '/cuenta/contrasena' : '/'
  const supabase = await crearClienteServidor()

  const code = p.get('code')
  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    if (!error) return ir(siguiente)
  }
  const tokenHash = p.get('token_hash')
  if (tokenHash && (tipo === 'recovery' || tipo === 'signup' || tipo === 'email')) {
    const { error } = await supabase.auth.verifyOtp({ type: tipo, token_hash: tokenHash })
    if (!error) return ir(siguiente)
  }
  return ir(siguiente === '/cuenta/contrasena' ? '/recuperar?error=enlace' : '/login?confirmado=1')
}
