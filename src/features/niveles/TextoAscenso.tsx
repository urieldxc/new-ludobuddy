import { RANGO_ETIQUETA } from '../../domain/formas'
import { InsigniaForma } from '../../ui/InsigniaForma'
import { Etiqueta } from '../../ui/Tabla'
import type { Ascenso } from './ascensos'

export const TEXTO_ESTADO = {
  pendiente: 'Pendiente',
  aprobada: 'Aprobada',
  rechazada: 'Rechazada',
  cancelada: 'Cancelada',
} as const
export const TONO_ESTADO = {
  pendiente: 'ambar',
  aprobada: 'verde',
  rechazada: 'rojo',
  cancelada: 'gris',
} as const

/** Lo que se propone: "Forma F2" o "Rango Iniziato". */
export function Propuesto({ a }: { a: Ascenso }) {
  return a.forma ? (
    <span className="flex items-center gap-2 text-sm">
      Forma <InsigniaForma forma={a.forma} />
    </span>
  ) : (
    <span className="text-sm">Rango {a.rango ? RANGO_ETIQUETA[a.rango] : ''}</span>
  )
}

/** Últimas propuestas ya resueltas, con el motivo si se rechazaron. */
export function Resueltas({ ascensos }: { ascensos: Ascenso[] }) {
  if (ascensos.length === 0) return null
  return (
    <details className="text-sm">
      <summary className="cursor-pointer font-semibold">Últimas resueltas</summary>
      <ul className="mt-2 flex flex-col gap-2">
        {ascensos.map((a) => (
          <li key={a.id} className="flex flex-wrap items-center gap-3">
            <span className="font-semibold">{a.alumno_nombre}</span>
            <Propuesto a={a} />
            <Etiqueta tono={TONO_ESTADO[a.estado]}>{TEXTO_ESTADO[a.estado]}</Etiqueta>
            {a.motivo ? <span className="text-tinta-suave">Motivo: {a.motivo}</span> : null}
          </li>
        ))}
      </ul>
    </details>
  )
}
