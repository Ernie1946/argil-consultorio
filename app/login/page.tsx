'use client'

import { Suspense, useState } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { crearClienteNavegador } from '@/lib/supabase/client'
import { claseCampo, claseEtiqueta } from '@/lib/estilos'
import { MarcoAcceso, Aviso } from '@/components/Acceso'

function Formulario() {
  const router = useRouter()
  const confirmado = useSearchParams().get('confirmado') === '1'
  const [error, setError] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  async function entrar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const d = new FormData(e.currentTarget)
    setEnviando(true)
    setError(null)
    const { error } = await crearClienteNavegador().auth.signInWithPassword({
      email: String(d.get('correo')).trim().toLowerCase(),
      password: String(d.get('contrasena')),
    })
    if (error) {
      setError(
        error.message === 'Invalid login credentials'
          ? 'Correo o contraseña incorrectos.'
          : error.message === 'Email not confirmed'
            ? 'Todavía no confirmas tu correo: abre el enlace que te enviamos.'
            : error.message,
      )
      setEnviando(false)
      return
    }
    router.replace('/')
    router.refresh()
  }

  return (
    <MarcoAcceso titulo="Entrar" subtitulo="Agenda, expediente y recetas de tu consultorio">
      {confirmado && <Aviso tipo="ok">Correo confirmado. Ya puedes entrar.</Aviso>}
      <form method="post" onSubmit={entrar} className="space-y-4">
        <label className={claseEtiqueta}>
          Correo
          <input name="correo" type="email" required autoComplete="email" autoCapitalize="none" className={claseCampo} />
        </label>
        <label className={claseEtiqueta}>
          Contraseña
          <input name="contrasena" type="password" required autoComplete="current-password" className={claseCampo} />
        </label>
        {error && <Aviso tipo="error">{error}</Aviso>}
        <button disabled={enviando} className="w-full rounded-lg bg-sky-700 py-2 font-medium text-white hover:bg-sky-800 disabled:opacity-60">
          {enviando ? 'Entrando…' : 'Entrar'}
        </button>
      </form>
      <div className="flex justify-between text-sm">
        <Link href="/recuperar" className="text-sky-700 hover:underline">
          ¿Olvidaste tu contraseña?
        </Link>
        <Link href="/registro" className="font-medium text-sky-700 hover:underline">
          Crear cuenta
        </Link>
      </div>
    </MarcoAcceso>
  )
}

export default function LoginPage() {
  return (
    <Suspense>
      <Formulario />
    </Suspense>
  )
}
