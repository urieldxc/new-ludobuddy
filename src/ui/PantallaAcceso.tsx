import type { ReactNode } from 'react'
import { BotonTema } from './BotonTema'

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
    <main className="relative flex min-h-dvh w-full items-start justify-center px-4 py-16 sm:items-center">
      <BotonTema className="absolute right-3 top-3" />
      <div className="flex w-full max-w-md flex-col gap-5">
        <div className="flex items-center justify-center gap-2.5">
          <img src={`${import.meta.env.BASE_URL}logo.png`} alt="" className="size-12" />
          <span className="text-xl font-extrabold tracking-tight">Ludobuddy</span>
        </div>
        <div className="overflow-hidden rounded-2xl border border-linea bg-superficie">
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
