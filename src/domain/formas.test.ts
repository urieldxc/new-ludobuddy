import { describe, expect, it } from 'vitest'
import {
  asistenciaPorForma,
  conjuntoFormasValido,
  aplicarAscenso,
  ascensosPosibles,
  formasDe,
  siguienteRango,
  type Forma,
} from './formas'

describe('formasDe', () => {
  it('un alumno sin formas cursa F1 (R1)', () => {
    expect(formasDe([])).toEqual(['F1'])
  })
  it('ordena las formas', () => {
    expect(formasDe(['F4D', 'F3L'])).toEqual(['F3L', 'F4D'])
  })
})

describe('ascensosPosibles (R2 a R5)', () => {
  it('en F1 solo se puede pasar a F2', () => {
    expect(ascensosPosibles(['F1'])).toEqual(['F2'])
  })
  it('en F2 solo a Ypsilon', () => {
    expect(ascensosPosibles(['F2'])).toEqual(['Ypsilon'])
  })
  it('en Ypsilon solo a F3L: no se abren armas todavía (CA8)', () => {
    expect(ascensosPosibles(['Ypsilon'])).toEqual(['F3L'])
  })
  it('con F3L se puede avanzar a F4L o añadir bastón o dagas', () => {
    expect(ascensosPosibles(['F3L'])).toEqual(['F4L', 'F3S', 'F3D'])
  })
  it('con dagas en marcha avanzan por separado y no se repite el arma', () => {
    expect(ascensosPosibles(['F4L', 'F3D'])).toEqual(['F5L', 'F4D', 'F3S'])
  })
  it('con F5 en todo no queda nada', () => {
    expect(ascensosPosibles(['F5L', 'F5S', 'F5D'])).toEqual([])
  })
})

describe('aplicarAscenso', () => {
  it('el destino sustituye a su predecesor', () => {
    expect(aplicarAscenso(['F1'], 'F2')).toEqual(['F2'])
    expect(aplicarAscenso(['Ypsilon'], 'F3L')).toEqual(['F3L'])
  })
  it('añadir un arma conserva el sable largo (CA8, CA9)', () => {
    expect(aplicarAscenso(['F3L'], 'F3D')).toEqual(['F3L', 'F3D'])
    expect(aplicarAscenso(['F4L'], 'F3S')).toEqual(['F4L', 'F3S'])
  })
  it('no se salta una forma (CA7)', () => {
    expect(() => aplicarAscenso(['F1'], 'Ypsilon')).toThrow()
    expect(() => aplicarAscenso(['F3L'], 'F5L')).toThrow()
  })
  it('no se añade un arma sin terminar Ypsilon (CA8)', () => {
    expect(() => aplicarAscenso(['Ypsilon'], 'F3D')).toThrow()
    expect(() => aplicarAscenso(['F2'], 'F3L')).toThrow()
  })
  it('no se retrocede ni se repite', () => {
    expect(() => aplicarAscenso(['F3L'], 'F3L')).toThrow()
    expect(() => aplicarAscenso(['F3L', 'F3D'], 'F3D')).toThrow()
  })
})

describe('siguienteRango (R6)', () => {
  it('sube de uno en uno', () => {
    expect(siguienteRango('novizzio')).toBe('iniziato')
    expect(siguienteRango('academico')).toBe('cavaliere')
  })
  it('Cavaliere es el último', () => {
    expect(siguienteRango('cavaliere')).toBeNull()
  })
})

describe('asistenciaPorForma (R13, R14)', () => {
  const claseDe = new Map<string, Forma | null>([
    ['c1', 'F4L'],
    ['c2', 'F3D'],
    ['c3', null],
  ])
  const formasAlumno = new Map<string, Forma[]>([
    ['a', ['F4L']],
    ['b', ['F4L']],
    ['c', ['F4L', 'F3D']],
    ['d', ['F1']],
  ])
  const fila = (alumnoId: string, claseId: string, estado: 'presente' | 'ausente') => ({
    alumnoId,
    claseId,
    fecha: '2026-10-05',
    tipo: 'regular' as const,
    estado,
    conAviso: false,
  })
  const matriculas = ['a', 'b', 'c', 'd'].map((alumnoId) => ({
    alumnoId,
    claseId: 'c1',
    desde: '2026-09-01',
    hasta: null,
  }))

  it('presentes entre apuntados: 3 de 4 que cursan F4L, y el que no la cursa no cuenta', () => {
    const r = asistenciaPorForma({
      filas: [
        fila('a', 'c1', 'presente'),
        fila('b', 'c1', 'ausente'),
        fila('c', 'c1', 'presente'),
        fila('d', 'c1', 'presente'),
      ],
      matriculas,
      claseDe,
      formasAlumno,
    })
    const f4l = r.find((x) => x.forma === 'F4L')
    expect(f4l).toMatchObject({ apuntados: 3, contables: 3, asistidas: 2 })
    expect(f4l?.porcentaje).toBeCloseTo(66.67, 1)
  })

  it('con aviso o sin aviso restan igual (CA11)', () => {
    const r = asistenciaPorForma({
      filas: [
        { ...fila('a', 'c1', 'ausente'), conAviso: true },
        fila('b', 'c1', 'ausente'),
        fila('c', 'c1', 'presente'),
      ],
      matriculas,
      claseDe,
      formasAlumno,
    })
    expect(r.find((x) => x.forma === 'F4L')?.porcentaje).toBeCloseTo(33.33, 1)
  })

  it('una forma con alumnos pero sin sesiones contables dice sin datos (CA12)', () => {
    const r = asistenciaPorForma({
      filas: [],
      matriculas: [{ alumnoId: 'c', claseId: 'c2', desde: '2026-09-01', hasta: null }],
      claseDe,
      formasAlumno,
    })
    expect(r.find((x) => x.forma === 'F3D')).toMatchObject({
      apuntados: 1,
      contables: 0,
      porcentaje: null,
    })
  })

  it('las clases sin forma y las recuperaciones no cuentan', () => {
    const r = asistenciaPorForma({
      filas: [
        fila('a', 'c3', 'presente'),
        { ...fila('a', 'c1', 'presente'), tipo: 'recuperacion' as const },
      ],
      matriculas: [
        ...matriculas,
        { alumnoId: 'a', claseId: 'c3', desde: '2026-09-01', hasta: null },
      ],
      claseDe,
      formasAlumno,
    })
    expect(r.every((x) => x.forma !== null)).toBe(true)
    expect(r.find((x) => x.forma === 'F4L')?.contables).toBe(0)
  })

  it('solo cuenta si estaba matriculado esa semana', () => {
    const r = asistenciaPorForma({
      filas: [fila('a', 'c1', 'presente')],
      matriculas: [{ alumnoId: 'a', claseId: 'c1', desde: '2026-11-01', hasta: null }],
      claseDe,
      formasAlumno,
    })
    expect(r.find((x) => x.forma === 'F4L')?.contables).toBe(0)
  })
})

describe('conjuntoFormasValido (ajuste directo)', () => {
  it('acepta una básica sola o avanzadas con sable largo', () => {
    expect(conjuntoFormasValido(['F2'])).toBe(true)
    expect(conjuntoFormasValido(['F4L', 'F3D', 'F5S'])).toBe(true)
  })
  it('rechaza lo vacío, mezclar básicas y avanzadas, armas sin sable largo y dos formas de un arma', () => {
    expect(conjuntoFormasValido([])).toBe(false)
    expect(conjuntoFormasValido(['F1', 'F3L'])).toBe(false)
    expect(conjuntoFormasValido(['F3D'])).toBe(false)
    expect(conjuntoFormasValido(['F3L', 'F4L'])).toBe(false)
    expect(conjuntoFormasValido(['F1', 'F2'])).toBe(false)
  })
})
