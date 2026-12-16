import { describe, expect, it } from 'vitest'
import {
  inicioDeSemana,
  suscripcionEnSemana,
  suscripcionPorSemana,
  type Matricula,
} from './suscripcion'

const lunes = { claseId: 'lunes', desde: '2026-09-07' } satisfies Matricula
const miercoles = { claseId: 'miercoles', desde: '2026-09-07' } satisfies Matricula
const viernes = { claseId: 'viernes', desde: '2026-09-07' } satisfies Matricula

describe('inicioDeSemana', () => {
  it('devuelve el lunes de la semana (lunes a domingo)', () => {
    expect(inicioDeSemana('2026-09-07')).toBe('2026-09-07') // lunes
    expect(inicioDeSemana('2026-09-09')).toBe('2026-09-07') // miércoles
    expect(inicioDeSemana('2026-09-13')).toBe('2026-09-07') // domingo
    expect(inicioDeSemana('2026-09-14')).toBe('2026-09-14')
  })

  it('funciona al cruzar mes y año', () => {
    expect(inicioDeSemana('2027-01-01')).toBe('2026-12-28')
  })
})

describe('suscripcionEnSemana (R2, CA5)', () => {
  it('N es el número de clases matriculadas esa semana', () => {
    expect(suscripcionEnSemana([lunes, miercoles, viernes], '2026-09-10')).toBe(3)
  })

  it('sin matrículas, N es 0', () => {
    expect(suscripcionEnSemana([], '2026-09-10')).toBe(0)
  })

  it('una matrícula cuenta desde la semana de su fecha de inicio, aunque empiece a mitad de semana', () => {
    const nueva = { claseId: 'jueves', desde: '2026-10-08' } // jueves
    expect(suscripcionEnSemana([lunes, nueva], '2026-10-05')).toBe(2) // lunes de esa semana
    expect(suscripcionEnSemana([lunes, nueva], '2026-09-28')).toBe(1) // semana anterior: no cambia
  })

  it('una baja rige desde la semana de su fecha y no altera las pasadas (CA5)', () => {
    const baja = { ...viernes, hasta: '2026-10-14' } // miércoles: deja de contar esa semana
    const m = [lunes, miercoles, baja]
    expect(suscripcionEnSemana(m, '2026-10-05')).toBe(3) // semana anterior
    expect(suscripcionEnSemana(m, '2026-10-14')).toBe(2) // semana de la baja
    expect(suscripcionEnSemana(m, '2026-11-02')).toBe(2)
  })

  it('cambiar de clase a mitad de periodo mantiene N sin duplicar', () => {
    const antes = { claseId: 'martes', desde: '2026-09-07', hasta: '2026-10-19' }
    const despues = { claseId: 'jueves', desde: '2026-10-19' }
    expect(suscripcionEnSemana([antes, despues], '2026-10-12')).toBe(1)
    expect(suscripcionEnSemana([antes, despues], '2026-10-19')).toBe(1)
  })

  it('la misma clase matriculada dos veces solo cuenta una', () => {
    const repetida = { claseId: 'lunes', desde: '2026-09-07' }
    expect(suscripcionEnSemana([lunes, repetida], '2026-09-10')).toBe(1)
  })
})

describe('suscripcionPorSemana', () => {
  it('lista N de cada semana del periodo con su lunes', () => {
    const baja = { ...viernes, hasta: '2026-09-21' }
    const r = suscripcionPorSemana([lunes, miercoles, baja], {
      inicio: '2026-09-07',
      fin: '2026-09-27',
    })
    expect(r).toEqual([
      { semana: '2026-09-07', n: 3 },
      { semana: '2026-09-14', n: 3 },
      { semana: '2026-09-21', n: 2 },
    ])
  })

  it('incluye la semana del día de inicio aunque no sea lunes', () => {
    const r = suscripcionPorSemana([lunes], { inicio: '2026-09-09', fin: '2026-09-09' })
    expect(r).toEqual([{ semana: '2026-09-07', n: 1 }])
  })
})
