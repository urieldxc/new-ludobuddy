import { createContext, useContext, type ReactNode } from 'react'

/** Clases de rejilla (`sm:grid-cols-[…]`) que comparten la cabecera y las filas. */
const Rejilla = createContext('')

/** Lista con aspecto de tabla. En móvil desaparece la cabecera y cada fila se apila. */
export function Tabla({
  columnas,
  rejilla,
  children,
}: {
  columnas: string[]
  rejilla: string
  children: ReactNode
}) {
  return (
    <div className="overflow-hidden rounded-2xl border border-linea bg-superficie">
      <div
        aria-hidden="true"
        className={`hidden gap-4 border-b border-linea px-5 py-3 text-xs font-bold uppercase tracking-wide text-tinta-suave sm:grid ${rejilla}`}
      >
        {columnas.map((c, i) => (
          <span key={i}>{c}</span>
        ))}
      </div>
      <Rejilla value={rejilla}>
        <ul className="divide-y divide-linea">{children}</ul>
      </Rejilla>
    </div>
  )
}

export function Fila({ children }: { children: ReactNode }) {
  const rejilla = useContext(Rejilla)
  return (
    <li
      className={`flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-5 py-3 transition-colors hover:bg-papel/50 sm:grid ${rejilla}`}
    >
      {children}
    </li>
  )
}

const TONOS = {
  verde: 'bg-profesor/10 text-profesor',
  rojo: 'bg-error/10 text-error',
  ambar: 'bg-alumno/15 text-alumno-texto',
  azul: 'bg-dean/10 text-dean',
  gris: 'bg-papel text-tinta-suave',
}

/** Píldora de estado. */
export function Etiqueta({
  tono = 'gris',
  children,
}: {
  tono?: keyof typeof TONOS
  children: ReactNode
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 justify-self-start rounded-full px-2.5 py-1 text-xs font-bold ${TONOS[tono]}`}
    >
      <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
      {children}
    </span>
  )
}
