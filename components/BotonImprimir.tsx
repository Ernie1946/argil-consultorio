'use client'

export function BotonImprimir({ texto = 'Imprimir' }: { texto?: string }) {
  return (
    <button onClick={() => window.print()} className="rounded-lg bg-sky-700 px-4 py-2 text-sm font-medium text-white hover:bg-sky-800">
      {texto}
    </button>
  )
}
