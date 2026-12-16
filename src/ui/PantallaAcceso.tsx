import type { ReactNode } from 'react'

/** Marco de las pantallas de acceso: una tarjeta blanca centrada sobre el fondo gris. */
export function PantallaAcceso({
  titulo,
  subtitulo,
  hoja,
  children,
}: {
  titulo: string
  subtitulo?: string
  /** Color de la franja superior de la tarjeta (por defecto, el acento). */
  hoja?: string
  children: ReactNode
}) {
  return (
    <main className="flex min-h-dvh w-full items-start justify-center px-4 py-8 sm:items-center sm:py-14">
      <div className="flex w-full max-w-md flex-col gap-5">
        <div className="flex items-center justify-center gap-2.5">
          <span
            aria-hidden="true"
            className="grid size-9 place-items-center rounded-lg bg-acento text-lg font-extrabold text-white"
          >
            L
          </span>
          <span className="text-xl font-extrabold tracking-tight">Ludosport</span>
        </div>
        <div className="overflow-hidden rounded-2xl border border-linea bg-white">
          <div
            aria-hidden="true"
            className="h-1"
            style={{ background: hoja ?? 'var(--color-acento)' }}
          />
          <div className="flex flex-col gap-6 px-6 py-7 sm:px-8">
            <header className="flex flex-col gap-2">
              <h1 className="text-2xl leading-tight sm:text-3xl">{titulo}</h1>
              {subtitulo ? <p className="text-tinta-suave">{subtitulo}</p> : null}
            </header>
            {children}
          </div>
        </div>
      </div>
    </main>
  )
}
