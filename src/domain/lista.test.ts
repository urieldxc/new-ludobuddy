import { describe, expect, it } from 'vitest'
import { generaRecuperable, listaInicial, resolverFila, validarLista } from './lista'

describe('listaInicial (R3)', () => {
  it('todos presentes salvo los que avisaron, que vienen ausentes con aviso', () => {
    expect(listaInicial(['ana', 'bea', 'cris'], ['bea'])).toEqual([
      { alumnoId: 'ana', estado: 'presente', conAviso: false },
      { alumnoId: 'bea', estado: 'ausente', conAviso: true },
      { alumnoId: 'cris', estado: 'presente', conAviso: false },
    ])
  })

  it('ignora avisos de alumnos que no están matriculados y no repite alumnos', () => {
    const l = listaInicial(['ana', 'ana'], ['zoe'])
    expect(l).toEqual([{ alumnoId: 'ana', estado: 'presente', conAviso: false }])
  })

  it('sin matriculados, la lista está vacía', () => {
    expect(listaInicial([], [])).toEqual([])
  })
})

describe('resolverFila (R2, R11)', () => {
  it('ausente con aviso registrado lleva la marca', () => {
    expect(resolverFila('ausente', true)).toEqual({ estado: 'ausente', conAviso: true })
  })

  it('ausente sin aviso no lleva la marca', () => {
    expect(resolverFila('ausente', false)).toEqual({ estado: 'ausente', conAviso: false })
  })

  it('si el alumno avisó pero el profesor lo marca presente, manda la lista: presente sin aviso', () => {
    expect(resolverFila('presente', true)).toEqual({ estado: 'presente', conAviso: false })
  })
})

describe('generaRecuperable (RN23)', () => {
  it('solo un ausente con aviso en una clase regular genera recuperable', () => {
    expect(generaRecuperable({ estado: 'ausente', conAviso: true }, 'regular')).toBe(true)
    expect(generaRecuperable({ estado: 'ausente', conAviso: false }, 'regular')).toBe(false)
    expect(generaRecuperable({ estado: 'presente', conAviso: false }, 'regular')).toBe(false)
  })

  it('una recuperación no genera otro recuperable', () => {
    expect(generaRecuperable({ estado: 'ausente', conAviso: true }, 'recuperacion')).toBe(false)
  })
})

describe('validarLista (CA3, RN1)', () => {
  it('acepta una lista con un estado por alumno', () => {
    expect(
      validarLista([
        { alumnoId: 'a', estado: 'presente' },
        { alumnoId: 'b', estado: 'ausente' },
      ]),
    ).toEqual([])
  })

  it('rechaza alumnos repetidos y estados desconocidos', () => {
    const errores = validarLista([
      { alumnoId: 'a', estado: 'presente' },
      { alumnoId: 'a', estado: 'ausente' },
      { alumnoId: 'b', estado: 'tarde' as never },
    ])
    expect(errores).toEqual([
      'El alumno a aparece más de una vez.',
      'El estado "tarde" del alumno b no es válido.',
    ])
  })
})
