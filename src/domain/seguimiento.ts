import type { EstadoAsistencia, TipoAsistencia } from './lista'

export type FilaSeguimiento = {
  sesionId: string
  fecha: string
  tipo: TipoAsistencia
  estado: EstadoAsistencia
  conAviso: boolean
}

/** Movimiento de tipo "concedido" ligado a una sesión (cantidad negativa si se deshizo). */
export type Concesion = { sesionId: string; cantidad: number; concedidoPor: string }

export type Ausencia = {
  sesionId: string
  fecha: string
  tipo: TipoAsistencia
  conAviso: boolean
  generaRecuperable: boolean
  /** Quién concedió el recuperable (RN30); null si no hay concesión vigente. */
  concedidoPor: string | null
}

/**
 * Seguimiento de ausencias de un alumno (spec 004, CA6): lista cronológica de sus ausencias,
 * con si llevaron aviso, si generaron recuperable y quién lo concedió. Solo una ausencia a una
 * clase regular genera recuperable: con aviso (RN23) o por concesión vigente del Dean (RN30).
 */
export function seguimientoAusencias(
  filas: readonly FilaSeguimiento[],
  concesiones: readonly Concesion[],
): Ausencia[] {
  return filas
    .filter((f) => f.estado === 'ausente')
    .map((f) => {
      const propias = concesiones.filter((c) => c.sesionId === f.sesionId)
      const vigente = propias.reduce((s, c) => s + c.cantidad, 0) > 0
      const quien = vigente
        ? ([...propias].reverse().find((c) => c.cantidad > 0)?.concedidoPor ?? null)
        : null
      return {
        sesionId: f.sesionId,
        fecha: f.fecha,
        tipo: f.tipo,
        conAviso: f.conAviso,
        generaRecuperable: f.tipo === 'regular' && (f.conAviso || vigente),
        concedidoPor: f.tipo === 'regular' ? quien : null,
      }
    })
    .sort((a, b) => (a.fecha < b.fecha ? -1 : a.fecha > b.fecha ? 1 : 0))
}
