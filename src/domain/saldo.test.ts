import { describe, expect, it } from 'vitest'
import { calcularSaldo, type Movimiento } from './saldo'

const m = (tipo: Movimiento['tipo'], cantidad = 1, periodo = 'p1'): Movimiento => ({
  tipo,
  cantidad,
  periodo,
})

describe('calcularSaldo (R1, R3, R5, R8)', () => {
  it('sin movimientos el saldo es 0', () => {
    expect(calcularSaldo([], 'p1')).toBe(0)
  })

  it('generado, concedido y devuelto suman', () => {
    expect(calcularSaldo([m('generado'), m('concedido'), m('devuelto')], 'p1')).toBe(3)
  })

  it('usado y perdido restan', () => {
    expect(calcularSaldo([m('generado', 2), m('usado'), m('perdido')], 'p1')).toBe(0)
  })

  it('ejemplo base: una falta con aviso genera 1 y recuperarla deja el saldo en 0 (CA1, CA2)', () => {
    expect(calcularSaldo([m('generado')], 'p1')).toBe(1)
    expect(calcularSaldo([m('generado'), m('usado')], 'p1')).toBe(0)
  })

  it('el ajuste manual aplica su signo', () => {
    expect(calcularSaldo([m('ajuste', 3), m('ajuste', -1)], 'p1')).toBe(2)
  })

  it('el saldo puede quedar negativo al corregir una lista (R8)', () => {
    expect(calcularSaldo([m('generado'), m('usado'), m('generado', -1)], 'p1')).toBe(-1)
  })

  it('los movimientos de otro periodo no cuentan: los recuperables caducan (R5, CA8)', () => {
    const movs = [m('generado', 2, 'p1'), m('generado', 1, 'p2')]
    expect(calcularSaldo(movs, 'p1')).toBe(2)
    expect(calcularSaldo(movs, 'p2')).toBe(1)
    expect(calcularSaldo(movs, 'p3')).toBe(0)
  })
})
