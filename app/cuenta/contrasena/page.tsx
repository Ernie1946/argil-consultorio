'use client'

import { useState } from 'react'
import Link from 'next/link'
import { crearClienteNavegador } from '@/lib/supabase/client'
import { claseCampo, claseEtiqueta } from '@/lib/estilos'
import { MarcoAcceso, Aviso } from '@/components/Acceso'

export default function ContrasenaPage() {
  const [estado, setEstado] = useState<{ error?: string; ok?: boolean }>({})
  const [enviando, setEnviando] = useState(false)

  async function cambiar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const d = new FormData(e.currentTarget)
    const nueva = String(d.get('nueva'))
    if (nueva.length < 8) return setEstado({ error: 'Mínimo 8 caracteres.' })
    if (nueva !== String(d.get('confirmar'))) return setEstado({ error: 'Las contraseñas no coinciden.' })
    setEnviando(true)
    const { error } = await crearClienteNavegador().auth.updateUser({ password: nueva })
    setEnviando(false)
    setEstado(error ? { error: error.message.includes('different from the old') ? 'La contraseña nueva debe ser distinta de la anterior.' : error.message } : { ok: true })
  }

  return (
    <MarcoAcceso titulo="Contraseña nueva">
      {estado.ok ? (
        <>
          <Aviso tipo="ok">Contraseña cambiada.</Aviso>
          <Link href="/" className="block text-center text-sm font-medium text-sky-700 hover:underline">
            Ir a mi consultorio
          </Link>
        </>
      ) : (
        <form method="post" onSubmit={cambiar} className="space-y-4">
          <label className={claseEtiqueta}>
            Contraseña nueva (mínimo 8 caracteres)
            <input name="nueva" type="password" required autoComplete="new-password" className={claseCampo} />
          </label>
          <label className={claseEtiqueta}>
            Repítela
            <input name="confirmar" type="password" required autoComplete="new-password" className={claseCampo} />
          </label>
          {estado.error && <Aviso tipo="error">{estado.error}</Aviso>}
          <button disabled={enviando} className="w-full rounded-lg bg-sky-700 py-2 font-medium text-white hover:bg-sky-800 disabled:opacity-60">
            Guardar
          </button>
        </form>
      )}
    </MarcoAcceso>
  )
}
