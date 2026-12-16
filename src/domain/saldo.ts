export type TipoMovimiento = 'generado' | 'concedido' | 'devuelto' | 'usado' | 'perdido' | 'ajuste'

export type Movimiento = {
  tipo: TipoMovimiento
  /** Siempre positiva, salvo en `ajuste` (con signo) y en las correcciones de una lista (R8). */
  cantidad: number
  /** Periodo de la sesión que origina el movimiento. */
  periodo: string
}

const SUMAN: readonly TipoMovimiento[] = ['generado', 'concedido', 'devuelto']
const RESTAN: readonly TipoMovimiento[] = ['usado', 'perdido']

/**
 * Saldo de recuperables de un periodo (spec 007: R1, R3, R5, R8): suma generados, concedidos
 * y devueltos, resta usados y perdidos, aplica el signo de los ajustes y puede ser negativo.
 * Los movimientos de otros periodos no cuentan: al cerrar el periodo los recuperables caducan.
 */
export function calcularSaldo(movimientos: readonly Movimiento[], periodo: string): number {
  let saldo = 0
  for (const mv of movimientos) {
    if (mv.periodo !== periodo) continue
    if (SUMAN.includes(mv.tipo)) saldo += mv.cantidad
    else if (RESTAN.includes(mv.tipo)) saldo -= mv.cantidad
    else saldo += mv.cantidad
  }
  return saldo
}
