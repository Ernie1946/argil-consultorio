// Marco de las pantallas de entrada (login, registro, recuperar)
export function MarcoAcceso({ titulo, subtitulo, children }: { titulo: string; subtitulo?: string; children: React.ReactNode }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-100 px-4 py-10">
      <div className="w-full max-w-sm space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="space-y-1 text-center">
          <p className="text-sm font-semibold tracking-wide text-sky-800">ARGIL Consultorio</p>
          <h1 className="text-xl font-semibold text-slate-900">{titulo}</h1>
          {subtitulo && <p className="text-sm text-slate-500">{subtitulo}</p>}
        </div>
        {children}
      </div>
    </main>
  )
}

export function Aviso({ tipo, children }: { tipo: 'error' | 'ok' | 'info'; children: React.ReactNode }) {
  const c = tipo === 'error' ? 'border-red-200 bg-red-50 text-red-700' : tipo === 'ok' ? 'border-emerald-200 bg-emerald-50 text-emerald-900' : 'border-amber-200 bg-amber-50 text-amber-900'
  return (
    <div role={tipo === 'error' ? 'alert' : 'status'} className={`rounded-lg border px-3 py-2 text-sm ${c}`}>
      {children}
    </div>
  )
}
