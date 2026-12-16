import { describe, expect, it } from 'vitest'
import { calcularSaldo } from './saldo'
import { efectoDeFila, movimientosDeCambio, type Cambio, type Efecto } from './movimientos'

describe('efectoDeFila (R1, CA1, CA2, CA4)', () => {
  it('ausente con aviso a una clase regular genera un recuperable', () => {
    expect(efectoDeFila('regular', 'ausente', true)).toBe('generado')
  })
  it('ausente sin aviso a una clase regular no genera nada', () => {
    expect(efectoDeFila('regular', 'ausente', false)).toBeNull()
  })
  it('presente en una clase regular no cambia el saldo', () => {
    expect(efectoDeFila('regular', 'presente', false)).toBeNull()
  })
  it('presente en una recuperación gasta un recuperable', () => {
    expect(efectoDeFila('recuperacion', 'presente', false)).toBe('usado')
  })
  it('ausente sin aviso en una recuperación pierde el recuperable (CA4)', () => {
    expect(efectoDeFila('recuperacion', 'ausente', false)).toBe('perdido')
  })
  it('ausente con aviso en una recuperación conserva el recuperable', () => {
    expect(efectoDeFila('recuperacion', 'ausente', true)).toBeNull()
  })
})

describe('movimientosDeCambio (R8, RN34)', () => {
  it('primera vez: aplica el efecto nuevo', () => {
    expect(movimientosDeCambio(null, 'generado')).toEqual([{ tipo: 'generado', cantidad: 1 }])
    expect(movimientosDeCambio(null, 'usado')).toEqual([{ tipo: 'usado', cantidad: 1 }])
    expect(movimientosDeCambio(null, 'perdido')).toEqual([{ tipo: 'perdido', cantidad: 1 }])
  })

  it('guardar dos veces lo mismo no duplica movimientos', () => {
    for (const e of [null, 'generado', 'usado', 'perdido'] as Efecto[]) {
      expect(movimientosDeCambio(e, e)).toEqual([])
    }
  })

  it('deshacer un generado resta 1; deshacer un usado o perdido lo devuelve', () => {
    expect(movimientosDeCambio('generado', null)).toEqual([{ tipo: 'generado', cantidad: -1 }])
    expect(movimientosDeCambio('usado', null)).toEqual([{ tipo: 'devuelto', cantidad: 1 }])
    expect(movimientosDeCambio('perdido', null)).toEqual([{ tipo: 'devuelto', cantidad: 1 }])
  })

  it('cambiar de un efecto a otro deshace el anterior y aplica el nuevo', () => {
    expect(movimientosDeCambio('usado', 'perdido')).toEqual([
      { tipo: 'devuelto', cantidad: 1 },
      { tipo: 'perdido', cantidad: 1 },
    ])
  })

  it('el saldo cuadra: generado, usado y luego se corrige la recuperación a ausente con aviso', () => {
    const p = 'p1'
    const con = (xs: Cambio[]) => xs.map((x) => ({ ...x, periodo: p }))
    const movs = [
      ...con(movimientosDeCambio(null, 'generado')),
      ...con(movimientosDeCambio(null, 'usado')),
    ]
    expect(calcularSaldo(movs, p)).toBe(0)
    movs.push(...con(movimientosDeCambio('usado', null)))
    expect(calcularSaldo(movs, p)).toBe(1)
  })

  it('corregir un generado ya gastado deja el saldo en negativo (R8)', () => {
    const p = 'p1'
    const hist = [
      { tipo: 'generado' as const, cantidad: 1, periodo: p },
      { tipo: 'usado' as const, cantidad: 1, periodo: p },
      ...movimientosDeCambio('generado', null).map((x) => ({ ...x, periodo: p })),
    ]
    expect(calcularSaldo(hist, p)).toBe(-1)
  })
})
