import Link from 'next/link'

// Marco de las páginas públicas de texto (aviso de privacidad, términos)
export function PaginaLegal({ titulo, actualizado, children }: { titulo: string; actualizado: string; children: React.ReactNode }) {
  return (
    <main className="min-h-screen bg-slate-100 px-4 py-8">
      <article className="mx-auto max-w-3xl space-y-4 rounded-xl bg-white p-6 text-sm leading-relaxed text-slate-800 shadow-sm sm:p-10 [&_h2]:mt-6 [&_h2]:text-base [&_h2]:font-semibold [&_h2]:text-slate-900 [&_li]:ml-5 [&_li]:list-disc">
        <Link href="/" className="text-sm font-semibold text-sky-800">
          ARGIL Consultorio
        </Link>
        <h1 className="text-2xl font-semibold text-slate-900">{titulo}</h1>
        <p className="text-xs text-slate-500">Última actualización: {actualizado}</p>
        {children}
      </article>
    </main>
  )
}
