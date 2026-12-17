import type { Metadata, Viewport } from 'next'
import './globals.css'

export const metadata: Metadata = {
  metadataBase: new URL('https://consultorio.argil.org'),
  title: 'ARGIL Consultorio',
  description: 'Expediente clínico, agenda y recetas para consultorios médicos',
  applicationName: 'ARGIL Consultorio',
  appleWebApp: { capable: true, title: 'ARGIL', statusBarStyle: 'default' },
  openGraph: {
    type: 'website',
    locale: 'es_MX',
    siteName: 'ARGIL Consultorio',
    title: 'ARGIL Consultorio · Expediente clínico y agenda para tu consultorio',
    description: 'Confirmación de citas por WhatsApp, receta con el Cuadro Básico y control de crónicos. 30 días gratis.',
  },
}

export const viewport: Viewport = { themeColor: '#0369a1' }

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es-MX">
      <body className="min-h-screen bg-slate-100 font-sans text-slate-900 antialiased">{children}</body>
    </html>
  )
}
