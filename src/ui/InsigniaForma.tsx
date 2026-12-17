import { ARMA_ETIQUETA, armaDe, RANGO_ETIQUETA, type Forma, type Rango } from '../domain/formas'
import { Etiqueta } from './Tabla'

const TONO = { L: 'azul', S: 'verde', D: 'rojo' } as const

/** Descripción larga de una forma, para el texto de ayuda y los lectores de pantalla. */
export function descripcionForma(forma: Forma): string {
  const arma = armaDe(forma)
  if (!arma) return forma === 'Ypsilon' ? 'Ypsilon (forma básica)' : `${forma} (forma básica)`
  return `Forma ${forma[1]} de ${ARMA_ETIQUETA[arma].toLowerCase()}`
}

/** Insignia de color de una forma: básicas gris y ámbar; avanzadas por arma (L azul, S verde, D rojo). */
export function InsigniaForma({ forma }: { forma: Forma }) {
  const arma = armaDe(forma)
  const tono = arma ? TONO[arma] : forma === 'Ypsilon' ? 'ambar' : 'gris'
  return (
    <span title={descripcionForma(forma)}>
      <Etiqueta tono={tono}>{forma}</Etiqueta>
    </span>
  )
}

export function InsigniaRango({ rango }: { rango: Rango }) {
  return <Etiqueta tono="gris">{RANGO_ETIQUETA[rango]}</Etiqueta>
}

/** Rango y formas de un alumno, una insignia por cada una. */
export function NivelAlumno({ formas, rango }: { formas: readonly Forma[]; rango: Rango }) {
  return (
    <span className="flex flex-wrap items-center gap-1.5">
      <InsigniaRango rango={rango} />
      {formas.map((f) => (
        <InsigniaForma key={f} forma={f} />
      ))}
    </span>
  )
}
