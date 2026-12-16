import { PLAZO_AVISO_HORAS } from './constantes'

export type EntradaApuntarse = {
  /** Saldo de recuperables del alumno en el periodo de la sesión. */
  saldo: number
  /** Sesiones de recuperación a las que ya está apuntado. */
  apuntadas: readonly string[]
  sesionId: string
  claseId: string
  /** Clases en las que el alumno está matriculado. */
  clasesMatriculadas: readonly string[]
  estado: 'activa' | 'cancelada'
  inicio: Date
  ahora: Date
}

export type MotivoNoApuntarse = 'sin_saldo' | 'tarde' | 'cancelada' | 'es_su_clase' | 'ya_apuntada'

export type ResultadoApuntarse =
  { permitido: true } | { permitido: false; motivo: MotivoNoApuntarse }

/**
 * ¿Puede el alumno apuntarse a esta sesión como recuperación? (spec 007: R2, R6, CA3).
 * Vale cualquier sesión futura de cualquier academia que no sea de una clase suya, hasta
 * `PLAZO_AVISO_HORAS` antes del inicio (inclusive), mientras el saldo menos las ya apuntadas sea mayor que 0.
 */
export function puedeApuntarse(e: EntradaApuntarse): ResultadoApuntarse {
  if (e.estado === 'cancelada') return { permitido: false, motivo: 'cancelada' }
  if (e.clasesMatriculadas.includes(e.claseId)) return { permitido: false, motivo: 'es_su_clase' }
  if (e.apuntadas.includes(e.sesionId)) return { permitido: false, motivo: 'ya_apuntada' }
  const limite = e.inicio.getTime() - PLAZO_AVISO_HORAS * 3_600_000
  if (e.ahora.getTime() > limite) return { permitido: false, motivo: 'tarde' }
  if (e.saldo - e.apuntadas.length <= 0) return { permitido: false, motivo: 'sin_saldo' }
  return { permitido: true }
}
