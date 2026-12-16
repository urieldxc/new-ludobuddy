import { describe, expect, it } from 'vitest'
import { compararAcademias } from './comparativa'
import type { ResumenAlumno } from './dashboard'

const r = (porcentaje: number | null, sinAviso = 0, saldo = 0, conAviso = 0): ResumenAlumno => ({
  suscritas: porcentaje === null ? 0 : 10,
  asistidas: porcentaje === null ? 0 : porcentaje / 10,
  porcentaje,
  ausenciasConAviso: conAviso,
  ausenciasSinAviso: sinAviso,
  generados: 0,
  usados: 0,
  saldo,
  saldoNegativo: saldo < 0,
  recuperacionesRealizadas: 0,
  meses: [],
})

describe('compararAcademias (HU5)', () => {
  it('agrupa por academia con porcentaje medio, ausencias sin aviso y saldo total', () => {
    const c = compararAcademias([
      { academiaId: 'A', resumen: r(80, 1, 1, 2) },
      { academiaId: 'A', resumen: r(60, 2, 2, 1) },
      { academiaId: 'B', resumen: r(100, 0, -1) },
    ])
    expect(c).toEqual([
      {
        academiaId: 'A',
        alumnos: 2,
        conDatos: 2,
        porcentajeMedio: 70,
        ausenciasConAviso: 3,
        ausenciasSinAviso: 3,
        saldoTotal: 3,
        recuperablesPendientes: 3,
      },
      {
        academiaId: 'B',
        alumnos: 1,
        conDatos: 1,
        porcentajeMedio: 100,
        ausenciasConAviso: 0,
        ausenciasSinAviso: 0,
        saldoTotal: -1,
        recuperablesPendientes: 0,
      },
    ])
  })

  it('no cuenta a los alumnos "sin datos" en el porcentaje medio', () => {
    const [a] = compararAcademias([
      { academiaId: 'A', resumen: r(90) },
      { academiaId: 'A', resumen: r(null) },
    ])
    expect(a).toMatchObject({ alumnos: 2, conDatos: 1, porcentajeMedio: 90 })
  })

  it('una academia sin datos se muestra como porcentaje null', () => {
    const [a] = compararAcademias([{ academiaId: 'A', resumen: r(null) }])
    expect(a).toMatchObject({ alumnos: 1, conDatos: 0, porcentajeMedio: null })
  })

  it('sin alumnos devuelve una lista vacía', () => {
    expect(compararAcademias([])).toEqual([])
  })
})
