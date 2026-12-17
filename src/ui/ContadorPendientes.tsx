import { usePendientes } from '../lib/pendientes/pendientes'

/** Número de cosas por aprobar junto a Personas en el menú; sin número si no hay ninguna (spec 010, R10). */
export function ContadorPendientes() {
  const { total } = usePendientes()
  if (total <= 0) return null
  return (
    <span
      aria-label={total === 1 ? '1 pendiente' : `${total} pendientes`}
      className="ml-auto grid min-w-6 place-items-center rounded-full bg-acento px-1.5 py-0.5 text-xs font-bold text-superficie"
    >
      {total}
    </span>
  )
}
