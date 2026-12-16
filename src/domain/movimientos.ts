import type { EstadoAsistencia, TipoAsistencia } from './lista'
import type { TipoMovimiento } from './saldo'

/** Efecto que una fila de asistencia tiene sobre el saldo; `null` si no lo toca. */
export type Efecto = 'generado' | 'usado' | 'perdido' | null

export type Cambio = { tipo: TipoMovimiento; cantidad: number }

/**
 * Efecto de una fila sobre el saldo (spec 007: R1, CA1, CA2, CA4):
 * ausente con aviso a una clase regular genera un recuperable (RN23); presente en una
 * recuperación lo gasta; ausente sin aviso en una recuperación lo pierde (RN28).
 */
export function efectoDeFila(
  tipo: TipoAsistencia,
  estado: EstadoAsistencia,
  conAviso: boolean,
): Efecto {
  if (tipo === 'regular') return estado === 'ausente' && conAviso ? 'generado' : null
  if (estado === 'presente') return 'usado'
  return conAviso ? null : 'perdido'
}

/**
 * Movimientos que hay que escribir cuando el efecto guardado pasa de `antes` a `despues`
 * (R8, RN34). Si no cambia no hay nada que escribir, así guardar dos veces la misma lista
 * no duplica movimientos. Deshacer un generado resta 1; deshacer un usado o un perdido lo devuelve.
 */
export function movimientosDeCambio(antes: Efecto, despues: Efecto): Cambio[] {
  if (antes === despues) return []
  const cambios: Cambio[] = []
  if (antes === 'generado') cambios.push({ tipo: 'generado', cantidad: -1 })
  else if (antes) cambios.push({ tipo: 'devuelto', cantidad: 1 })
  if (despues) cambios.push({ tipo: despues, cantidad: 1 })
  return cambios
}
