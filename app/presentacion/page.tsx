import type { Metadata } from 'next'
import Visor from './Visor'
import { DIAPOSITIVAS } from './diapositivas'
import './presentacion.css'

export const metadata: Metadata = {
  title: 'Presentación · ARGIL Consultorio',
  description: 'Conoce ARGIL Consultorio en 14 diapositivas: agenda con confirmación por WhatsApp, expediente, receta, control de crónicos y prevención.',
  alternates: { canonical: '/presentacion' },
  openGraph: {
    title: 'ARGIL Consultorio · Presentación',
    description: 'Expediente clínico y agenda para tu consultorio. 30 días gratis.',
    url: '/presentacion',
  },
}

export default function Presentacion() {
  return (
    <>
      {/* Tipografías de la presentación */}
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
      {/* eslint-disable-next-line @next/next/no-page-custom-font -- solo esta página usa estas letras */}
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@300..700&family=Inter:wght@400;600&display=swap"
        precedence="default"
      />
      <Visor diapositivas={DIAPOSITIVAS} />
    </>
  )
}
