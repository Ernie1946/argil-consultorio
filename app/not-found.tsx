import Link from 'next/link'

export default function NoEncontrado() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-3 px-4 text-center">
      <h1 className="text-xl font-semibold">No se encontró</h1>
      <p className="text-sm text-slate-600">La página no existe o no es de tu consultorio.</p>
      <Link href="/" className="text-sky-700 hover:underline">
        Ir al inicio
      </Link>
    </main>
  )
}
