'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { crearClienteNavegador } from '@/lib/supabase/client'
import { claseCampo, claseEtiqueta } from '@/lib/estilos'
import { MarcoAcceso, Aviso } from '@/components/Acceso'

// Cuenta nueva: la usa el médico (30 días de prueba) y también la asistente
// que su médico ya invitó con su correo.
export default function RegistroPage() {
  const router = useRouter()
  const [error, setError] = useState<string | null>(null)
  const [revisaCorreo, setRevisaCorreo] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  async function registrar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const d = new FormData(e.currentTarget)
    const correo = String(d.get('correo')).trim().toLowerCase()
    const contrasena = String(d.get('contrasena'))
    if (contrasena.length < 8) return setError('La contraseña debe tener al menos 8 caracteres.')
    if (contrasena !== String(d.get('confirmar'))) return setError('Las contraseñas no coinciden.')
    if (!d.get('aviso')) return setError('Para continuar acepta el aviso de privacidad y los términos.')
    setEnviando(true)
    setError(null)
    const { data, error } = await crearClienteNavegador().auth.signUp({
      email: correo,
      password: contrasena,
      options: { emailRedirectTo: `${window.location.origin}/auth/confirmar` },
    })
    setEnviando(false)
    if (error) {
      setError(error.message.includes('already registered') ? 'Ese correo ya tiene cuenta. Entra o recupera tu contraseña.' : error.message)
      return
    }
    // Con confirmación de correo activa no hay sesión todavía
    if (!data.session) {
      setRevisaCorreo(correo)
      return
    }
    router.replace('/')
    router.refresh()
  }

  if (revisaCorreo)
    return (
      <MarcoAcceso titulo="Revisa tu correo">
        <Aviso tipo="ok">
          Te enviamos un enlace a <strong>{revisaCorreo}</strong> para confirmar tu cuenta. Ábrelo y después entra con tu contraseña (revisa también correo no
          deseado).
        </Aviso>
        <Link href="/manual#instalar" className="block rounded-lg border border-sky-200 bg-sky-50 p-3 text-sm text-sky-900 hover:bg-sky-100">
          📲 Mientras llega el correo: <strong>instala ARGIL Consultorio como app</strong> en este equipo.
        </Link>
        <Link href="/login" className="block text-center text-sm text-sky-700 hover:underline">
          Ir a entrar
        </Link>
      </MarcoAcceso>
    )

  return (
    <MarcoAcceso titulo="Crear cuenta" subtitulo="Médicos: 30 días de prueba sin tarjeta. Asistentes: usa el correo que te registró tu médico.">
      <Link href="/manual" target="_blank" className="block rounded-lg border border-sky-200 bg-sky-50 p-3 text-sm text-sky-900 hover:bg-sky-100">
        📲 <strong>Antes de empezar:</strong> mira el manual y aprende a instalarlo como app en tu celular, tableta y computadora.
      </Link>
      <form method="post" onSubmit={registrar} className="space-y-4">
        <label className={claseEtiqueta}>
          Correo
          <input name="correo" type="email" required autoComplete="email" autoCapitalize="none" className={claseCampo} />
        </label>
        <label className={claseEtiqueta}>
          Contraseña (mínimo 8 caracteres)
          <input name="contrasena" type="password" required minLength={8} autoComplete="new-password" className={claseCampo} />
        </label>
        <label className={claseEtiqueta}>
          Repite la contraseña
          <input name="confirmar" type="password" required autoComplete="new-password" className={claseCampo} />
        </label>
        <label className="flex items-start gap-2 text-sm text-slate-700">
          <input type="checkbox" name="aviso" className="mt-1" />
          <span>
            Acepto el{' '}
            <a href="/privacidad" target="_blank" className="text-sky-700 underline">
              aviso de privacidad
            </a>{' '}
            y los{' '}
            <a href="/terminos" target="_blank" className="text-sky-700 underline">
              términos de uso
            </a>
            . Los datos de mis pacientes son míos; ARGIL los resguarda como encargado.
          </span>
        </label>
        {error && <Aviso tipo="error">{error}</Aviso>}
        <button disabled={enviando} className="w-full rounded-lg bg-sky-700 py-2 font-medium text-white hover:bg-sky-800 disabled:opacity-60">
          {enviando ? 'Creando…' : 'Crear cuenta'}
        </button>
      </form>
      <Link href="/login" className="block text-center text-sm text-sky-700 hover:underline">
        Ya tengo cuenta
      </Link>
    </MarcoAcceso>
  )
}
