import type { Metadata, Viewport } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'ARGIL Consultorio',
  description: 'Expediente clínico, agenda y recetas para consultorios médicos',
}

export const viewport: Viewport = { themeColor: '#0369a1' }

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es-MX">
      <body className="min-h-screen bg-slate-100 font-sans text-slate-900 antialiased">{children}</body>
    </html>
  )
}
