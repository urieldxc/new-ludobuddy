import { describe, expect, it } from 'vitest'
import { puedePasarLista, type EntradaPlazo } from './plazos'

const inicio = new Date('2026-12-14T17:00:00Z') // lunes 18:00 en Madrid
const horas = (h: number) => new Date(inicio.getTime() + h * 3600_000)

const base: EntradaPlazo = {
  rol: 'profesor',
  asignado: true,
  estado: 'activa',
  inicio,
  ahora: horas(1),
  plazoHoras: 24,
}

describe('puedePasarLista (R5, CA4, CA5, CA7)', () => {
  it('el titular o sustituto pasa lista una vez empezada la sesión', () => {
    expect(puedePasarLista(base)).toEqual({ permitido: true, fueraDePlazo: false })
    expect(puedePasarLista({ ...base, ahora: inicio })).toMatchObject({ permitido: true })
  })

  it('nadie pasa lista en una sesión futura (CA4)', () => {
    for (const rol of ['profesor', 'dean', 'rector'] as const) {
      expect(puedePasarLista({ ...base, rol, ahora: horas(-1) })).toMatchObject({
        permitido: false,
        motivo: 'futura',
      })
    }
  })

  it('nadie pasa lista en una sesión cancelada (CA5)', () => {
    for (const rol of ['profesor', 'dean', 'rector'] as const) {
      expect(puedePasarLista({ ...base, rol, estado: 'cancelada' })).toMatchObject({
        permitido: false,
        motivo: 'cancelada',
      })
    }
  })

  it('el profesor puede corregir hasta justo el final del plazo y no después (CA7)', () => {
    expect(puedePasarLista({ ...base, ahora: horas(24) })).toMatchObject({ permitido: true })
    expect(puedePasarLista({ ...base, ahora: new Date(horas(24).getTime() + 1) })).toEqual({
      permitido: false,
      motivo: 'fuera_de_plazo',
      fueraDePlazo: true,
    })
  })

  it('respeta un plazo configurado distinto de 24 horas', () => {
    expect(puedePasarLista({ ...base, plazoHoras: 48, ahora: horas(30) })).toMatchObject({
      permitido: true,
    })
    expect(puedePasarLista({ ...base, plazoHoras: 2, ahora: horas(3) })).toMatchObject({
      permitido: false,
    })
  })

  it('un profesor no asignado a la sesión no puede', () => {
    expect(puedePasarLista({ ...base, asignado: false })).toMatchObject({
      permitido: false,
      motivo: 'sin_permiso',
    })
  })

  it('el Dean puede en cualquier momento tras el inicio, y se marca si es fuera de plazo (R5)', () => {
    expect(puedePasarLista({ ...base, rol: 'dean', asignado: false })).toEqual({
      permitido: true,
      fueraDePlazo: false,
    })
    expect(puedePasarLista({ ...base, rol: 'dean', asignado: false, ahora: horas(500) })).toEqual({
      permitido: true,
      fueraDePlazo: true,
    })
  })

  it('el Rector solo corrige fuera de plazo, nunca pasa lista en plazo', () => {
    expect(puedePasarLista({ ...base, rol: 'rector', asignado: false })).toMatchObject({
      permitido: false,
      motivo: 'sin_permiso',
    })
    expect(puedePasarLista({ ...base, rol: 'rector', asignado: false, ahora: horas(48) })).toEqual({
      permitido: true,
      fueraDePlazo: true,
    })
  })
})
