'use client'

// Formulario que pide confirmación antes de una acción que no se deshace
export function FormConfirmar({ accion, mensaje, children, className }: { accion: (d: FormData) => void | Promise<void>; mensaje: string; children: React.ReactNode; className?: string }) {
  return (
    <form
      action={accion}
      className={className}
      onSubmit={(e) => {
        if (!window.confirm(mensaje)) e.preventDefault()
      }}
    >
      {children}
    </form>
  )
}
