import { crearClienteServidor } from '@/lib/supabase/server'

// Enlace temporal (1 hora) al logo privado del médico; null si no hay o falla
export async function urlLogo(ruta: string | null) {
  if (!ruta) return null
  try {
    const supabase = await crearClienteServidor()
    const { data } = await supabase.storage.from('logos').createSignedUrl(ruta, 3600)
    return data?.signedUrl ?? null
  } catch {
    return null
  }
}
