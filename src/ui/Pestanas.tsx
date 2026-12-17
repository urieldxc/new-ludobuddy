import { useCallback, type ReactNode } from 'react'
import { useSearchParams } from 'react-router-dom'

export type Pestana = { id: string; texto: string; contenido: ReactNode }

/** Pestaña activa, guardada en la dirección como `?pestana=…` (spec 010, R3). */
export function usePestana(ids: readonly string[]): [string, (id: string) => void] {
  const [params, setParams] = useSearchParams()
  const pedida = params.get('pestana')
  const activa = pedida && ids.includes(pedida) ? pedida : (ids[0] ?? '')
  const elegir = useCallback(
    (id: string) =>
      setParams((previos) => {
        const siguientes = new URLSearchParams(previos)
        siguientes.set('pestana', id)
        return siguientes
      }),
    [setParams],
  )
  return [activa, elegir]
}

/**
 * Entrada del menú con su título y sus pestañas. Solo se pinta el contenido de la pestaña activa,
 * así las demás pantallas no cargan datos hasta que se abren. Con una sola pestaña no hay barra.
 */
export function PaginaConPestanas({
  titulo,
  pestanas,
}: {
  titulo: string
  pestanas: readonly Pestana[]
}) {
  const [activa, elegir] = usePestana(pestanas.map((p) => p.id))
  const actual = pestanas.find((p) => p.id === activa)
  return (
    <section className="flex min-w-0 flex-col gap-6">
      <h1 className="text-3xl font-bold">{titulo}</h1>
      {pestanas.length > 1 ? (
        <div
          role="tablist"
          aria-label={titulo}
          className="flex max-w-full gap-1 overflow-x-auto overflow-y-hidden shadow-[inset_0_-2px_0_var(--color-linea)]"
        >
          {pestanas.map((p) => (
            <button
              key={p.id}
              type="button"
              role="tab"
              id={`pestana-${p.id}`}
              aria-selected={p.id === activa}
              aria-controls={`panel-${p.id}`}
              onClick={() => elegir(p.id)}
              className={`shrink-0 whitespace-nowrap border-b-2 px-4 py-2.5 text-sm font-bold transition-colors ${
                p.id === activa
                  ? 'border-acento text-acento'
                  : 'border-transparent text-tinta-suave hover:text-tinta'
              }`}
            >
              {p.texto}
            </button>
          ))}
        </div>
      ) : null}
      {actual ? (
        <div
          {...(pestanas.length > 1
            ? { role: 'tabpanel', 'aria-labelledby': `pestana-${actual.id}` }
            : {})}
          id={`panel-${actual.id}`}
        >
          {actual.contenido}
        </div>
      ) : null}
    </section>
  )
}
