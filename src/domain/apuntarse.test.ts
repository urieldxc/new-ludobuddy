import { describe, expect, it } from 'vitest'
import { puedeApuntarse, type EntradaApuntarse } from './apuntarse'

const inicio = new Date('2026-10-05T16:00:00Z')
const base: EntradaApuntarse = {
  saldo: 1,
  apuntadas: [],
  sesionId: 's1',
  claseId: 'c-otra',
  clasesMatriculadas: ['c-propia'],
  estado: 'activa',
  inicio,
  ahora: new Date('2026-10-05T10:00:00Z'),
}

describe('puedeApuntarse (R2, R6, CA3, CA11)', () => {
  it('con saldo 1 y ninguna apuntada, puede', () => {
    expect(puedeApuntarse(base)).toEqual({ permitido: true })
  })

  it('con saldo 0 no puede (CA3)', () => {
    expect(puedeApuntarse({ ...base, saldo: 0 })).toEqual({ permitido: false, motivo: 'sin_saldo' })
  })

  it('con saldo negativo no puede (R8)', () => {
    expect(puedeApuntarse({ ...base, saldo: -1 })).toEqual({
      permitido: false,
      motivo: 'sin_saldo',
    })
  })

  it('el saldo menos las apuntadas debe ser mayor que 0 (R2)', () => {
    const una = { ...base, saldo: 2, apuntadas: ['s0'] }
    expect(puedeApuntarse(una).permitido).toBe(true)
    const dos = { ...base, saldo: 2, apuntadas: ['s0', 's9'] }
    expect(puedeApuntarse(dos)).toEqual({ permitido: false, motivo: 'sin_saldo' })
  })

  it('a 2 horas justas puede; a menos, no (RN25)', () => {
    const justo = { ...base, ahora: new Date('2026-10-05T14:00:00Z') }
    expect(puedeApuntarse(justo).permitido).toBe(true)
    const tarde = { ...base, ahora: new Date('2026-10-05T14:00:01Z') }
    expect(puedeApuntarse(tarde)).toEqual({ permitido: false, motivo: 'tarde' })
  })

  it('una sesión ya empezada no admite apuntarse', () => {
    const pasada = { ...base, ahora: new Date('2026-10-05T17:00:00Z') }
    expect(puedeApuntarse(pasada)).toEqual({ permitido: false, motivo: 'tarde' })
  })

  it('una sesión cancelada no admite apuntarse', () => {
    expect(puedeApuntarse({ ...base, estado: 'cancelada' })).toEqual({
      permitido: false,
      motivo: 'cancelada',
    })
  })

  it('no puede apuntarse a una clase en la que ya está matriculado', () => {
    expect(puedeApuntarse({ ...base, claseId: 'c-propia' })).toEqual({
      permitido: false,
      motivo: 'es_su_clase',
    })
  })

  it('no puede apuntarse dos veces a la misma sesión', () => {
    expect(puedeApuntarse({ ...base, saldo: 3, apuntadas: ['s1'] })).toEqual({
      permitido: false,
      motivo: 'ya_apuntada',
    })
  })
})
