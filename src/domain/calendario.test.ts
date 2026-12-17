import { describe, expect, it } from 'vitest'
import { diasDeSemana, lunesDe, solapes, sumarDias } from './calendario'

describe('fechas del calendario (R1, R2)', () => {
  it('suma días cruzando mes y año', () => {
    expect(sumarDias('2026-12-30', 3)).toBe('2027-01-02')
    expect(sumarDias('2026-03-01', -1)).toBe('2026-02-28')
  })
  it('el lunes de cualquier día de la semana es el mismo', () => {
    expect(lunesDe('2026-12-14')).toBe('2026-12-14')
    expect(lunesDe('2026-12-17')).toBe('2026-12-14')
    expect(lunesDe('2026-12-20')).toBe('2026-12-14')
  })
  it('el domingo pertenece a la semana que empezó el lunes anterior', () => {
    expect(lunesDe('2027-01-03')).toBe('2026-12-28')
  })
  it('una semana tiene siete días de lunes a domingo', () => {
    const d = diasDeSemana('2026-12-28')
    expect(d).toHaveLength(7)
    expect(d[0]).toBe('2026-12-28')
    expect(d[6]).toBe('2027-01-03')
  })
})

describe('solapes (R4)', () => {
  it('un evento solo ocupa todo el ancho', () => {
    expect(solapes([{ hora: '18:00' }])).toEqual([{ hora: '18:00', col: 0, cols: 1 }])
  })
  it('dos eventos a la misma hora se reparten en dos columnas', () => {
    const r = solapes([
      { hora: '18:00', n: 'a' },
      { hora: '18:00', n: 'b' },
    ])
    expect(r.map((e) => [e.col, e.cols])).toEqual([
      [0, 2],
      [1, 2],
    ])
  })
  it('eventos que no coinciden no comparten columnas', () => {
    const r = solapes([{ hora: '17:00' }, { hora: '18:00' }])
    expect(r.every((e) => e.cols === 1 && e.col === 0)).toBe(true)
  })
  it('un evento a y media se solapa con el de la hora en punto', () => {
    const r = solapes([{ hora: '18:00' }, { hora: '18:30' }])
    expect(r.map((e) => [e.col, e.cols])).toEqual([
      [0, 2],
      [1, 2],
    ])
  })
})
