import { describe, expect, it } from 'vitest'
import { instanteMadrid, puedeAvisar } from './tiempo'

describe('instanteMadrid', () => {
  it('en invierno Madrid va una hora por delante de UTC', () => {
    expect(instanteMadrid('2026-12-15', '19:00').toISOString()).toBe('2026-12-15T18:00:00.000Z')
  })
  it('en verano Madrid va dos horas por delante de UTC', () => {
    expect(instanteMadrid('2026-07-15', '19:00').toISOString()).toBe('2026-07-15T17:00:00.000Z')
  })
  it('respeta el cambio de hora de marzo (03:00 ya es horario de verano)', () => {
    expect(instanteMadrid('2026-03-29', '03:00').toISOString()).toBe('2026-03-29T01:00:00.000Z')
  })
  it('respeta el cambio de hora de octubre (01:00 sigue en verano)', () => {
    expect(instanteMadrid('2026-10-25', '01:00').toISOString()).toBe('2026-10-24T23:00:00.000Z')
  })
})

describe('puedeAvisar (hasta 2 horas antes)', () => {
  const sesion = { fecha: '2026-12-15', hora: '19:00' } // 18:00Z
  it('puede avisar 3 horas antes', () => {
    expect(puedeAvisar(sesion, new Date('2026-12-15T15:00:00Z'))).toBe(true)
  })
  it('puede avisar justo 2 horas antes', () => {
    expect(puedeAvisar(sesion, new Date('2026-12-15T16:00:00Z'))).toBe(true)
  })
  it('no puede avisar con menos de 2 horas', () => {
    expect(puedeAvisar(sesion, new Date('2026-12-15T16:00:01Z'))).toBe(false)
  })
  it('no puede avisar con la sesión ya empezada', () => {
    expect(puedeAvisar(sesion, new Date('2026-12-15T18:30:00Z'))).toBe(false)
  })
})
