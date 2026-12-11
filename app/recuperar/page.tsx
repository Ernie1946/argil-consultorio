'use client'

import { Suspense, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { crearClienteNavegador } from '@/lib/supabase/client'
import { claseCampo, claseEtiqueta } from '@/lib/estilos'
import { MarcoAcceso, Aviso } from '@/components/Acceso'

function Formulario() {
  const enlaceMalo = useSearchParams().get('error') === 'enlace'
  const [enviado, setEnviado] = useState(false)
  const [enviando, setEnviando] = useState(false)

  async function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setEnviando(true)
    const correo = String(new FormData(e.currentTarget).get('correo')).trim().toLowerCase()
    await crearClienteNavegador().auth.resetPasswordForEmail(correo, { redirectTo: `${window.location.origin}/auth/confirmar?siguiente=/cuenta/contrasena` })
    setEnviando(false)
    setEnviado(true) // misma respuesta exista o no la cuenta
  }

  return (
    <MarcoAcceso titulo="¿Olvidaste tu contraseña?" subtitulo="Te enviamos un enlace para crear una nueva.">
      {enlaceMalo && <Aviso tipo="info">El enlace ya se usó o venció. Pide uno nuevo.</Aviso>}
      {enviado ? (
        <Aviso tipo="ok">Si el correo tiene cuenta, en unos minutos te llegará el enlace (revisa correo no deseado). Sirve una vez y vence en una hora.</Aviso>
      ) : (
        <form method="post" onSubmit={enviar} className="space-y-4">
          <label className={claseEtiqueta}>
            Correo
            <input name="correo" type="email" required autoComplete="email" className={claseCampo} />
          </label>
          <button disabled={enviando} className="w-full rounded-lg bg-sky-700 py-2 font-medium text-white hover:bg-sky-800 disabled:opacity-60">
            {enviando ? 'Enviando…' : 'Enviarme el enlace'}
          </button>
        </form>
      )}
      <Link href="/login" className="block text-center text-sm text-sky-700 hover:underline">
        ← Volver a entrar
      </Link>
    </MarcoAcceso>
  )
}

export default function RecuperarPage() {
  return (
    <Suspense>
      <Formulario />
    </Suspense>
  )
}
