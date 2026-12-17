import type { MetadataRoute } from 'next'

// Para instalar ARGIL Consultorio como app en el celular, la tableta o la computadora
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'ARGIL Consultorio',
    short_name: 'ARGIL',
    description: 'Expediente clínico, agenda y recetas para tu consultorio',
    start_url: '/agenda',
    scope: '/',
    display: 'standalone',
    orientation: 'any',
    lang: 'es-MX',
    background_color: '#0f1d26',
    theme_color: '#0369a1',
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  }
}
