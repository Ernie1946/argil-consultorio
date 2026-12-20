import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

// Antes de cada página: refresca la sesión y manda a /login a quien no la tiene.
const PUBLICAS = ['/login', '/registro', '/recuperar', '/auth/', '/r/', '/c/', '/privacidad', '/terminos', '/manifest.webmanifest', '/robots.txt', '/sitemap.xml', '/opengraph-image', '/presentacion', '/manual']

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request })
  const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    cookies: {
      getAll() {
        return request.cookies.getAll()
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
        response = NextResponse.next({ request })
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options))
      },
    },
  })

  // getClaims() valida la firma del token
  const { data } = await supabase.auth.getClaims()
  const conSesion = !!data?.claims
  const ruta = request.nextUrl.pathname
  const publica = ruta === '/' || PUBLICAS.some((p) => ruta.startsWith(p))

  if (!conSesion && !publica) return redirigir(request, response, '/login')
  if (conSesion && (ruta.startsWith('/login') || ruta.startsWith('/registro'))) return redirigir(request, response, '/')
  return response
}

function redirigir(request: NextRequest, response: NextResponse, destino: string) {
  const url = request.nextUrl.clone()
  url.pathname = destino
  url.search = ''
  const r = NextResponse.redirect(url)
  response.cookies.getAll().forEach((c) => r.cookies.set(c))
  return r
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)'],
}
