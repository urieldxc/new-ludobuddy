import { describe, expect, it } from 'vitest'
import { esMenorDeEdad } from './constantes'

describe('esMenorDeEdad', () => {
  it('es adulto el día que cumple 18', () => {
    expect(esMenorDeEdad('2008-12-15', '2026-12-15')).toBe(false)
  })
  it('es menor un día antes de cumplir 18', () => {
    expect(esMenorDeEdad('2008-12-16', '2026-12-15')).toBe(true)
  })
  it('un niño es menor', () => {
    expect(esMenorDeEdad('2015-03-01', '2026-12-15')).toBe(true)
  })
  it('rechaza fechas con formato inválido', () => {
    expect(() => esMenorDeEdad('15/12/2008', '2026-12-15')).toThrow()
  })
})
