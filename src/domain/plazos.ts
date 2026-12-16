export type RolLista = 'rector' | 'dean' | 'profesor'

export type EntradaPlazo = {
  rol: RolLista
  /** Es el profesor titular o el sustituto de esta sesión. */
  asignado: boolean
  estado: 'activa' | 'cancelada'
  /** Instante de inicio de la sesión. */
  inicio: Date
  ahora: Date
  /** Plazo de corrección en horas, contado desde el inicio de la sesión (RN5). */
  plazoHoras: number
}

export type MotivoDenegado = 'futura' | 'cancelada' | 'fuera_de_plazo' | 'sin_permiso'

export type ResultadoPlazo =
  | { permitido: true; fueraDePlazo: boolean }
  | { permitido: false; motivo: MotivoDenegado; fueraDePlazo?: boolean }

/**
 * ¿Puede esta persona pasar o corregir la lista ahora? (spec 003: R5, CA4, CA5, CA7)
 * - Sesión futura o cancelada: nadie (RN3, RN13).
 * - Profesor titular o sustituto: desde el inicio y hasta el final del plazo, inclusive.
 * - Dean: siempre tras el inicio; `fueraDePlazo` indica que la corrección debe auditarse.
 * - Rector: solo fuera de plazo (corrección auditada), según la matriz de permisos de la spec 001.
 */
export function puedePasarLista(e: EntradaPlazo): ResultadoPlazo {
  if (e.estado === 'cancelada') return { permitido: false, motivo: 'cancelada' }
  if (e.ahora.getTime() < e.inicio.getTime()) return { permitido: false, motivo: 'futura' }

  const fueraDePlazo = e.ahora.getTime() > e.inicio.getTime() + e.plazoHoras * 3_600_000

  if (e.rol === 'dean') return { permitido: true, fueraDePlazo }
  if (e.rol === 'rector') {
    return fueraDePlazo
      ? { permitido: true, fueraDePlazo }
      : { permitido: false, motivo: 'sin_permiso' }
  }
  if (!e.asignado) return { permitido: false, motivo: 'sin_permiso' }
  return fueraDePlazo
    ? { permitido: false, motivo: 'fuera_de_plazo', fueraDePlazo }
    : { permitido: true, fueraDePlazo }
}
