import type { ReactNode } from 'react'

/** Marco de las pantallas de acceso: la hoja de luz a un lado y el formulario al otro. */
export function PantallaAcceso({
  titulo,
  subtitulo,
  hoja,
  children,
}: {
  titulo: string
  subtitulo?: string
  hoja?: string
  children: ReactNode
}) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-4xl items-stretch gap-6 px-5 py-8 sm:gap-12 sm:px-8 sm:py-14">
      <div
        aria-hidden="true"
        className="hoja w-1 shrink-0 rounded-full sm:w-1.5"
        style={hoja ? ({ '--hoja': hoja } as React.CSSProperties) : undefined}
      />
      <div className="flex w-full max-w-md flex-col justify-center gap-6">
        <header className="flex flex-col gap-2">
          <p className="font-display text-lg font-bold text-tinta-suave">Ludosport</p>
          <h1 className="text-3xl font-bold leading-tight sm:text-4xl">{titulo}</h1>
          {subtitulo ? <p className="text-tinta-suave">{subtitulo}</p> : null}
        </header>
        {children}
      </div>
    </main>
  )
}
