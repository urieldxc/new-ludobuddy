import { describe, expect, it } from 'vitest'
import { validarFilasAlumnos, type ContextoCsv } from './csvAlumnos'

const ctx: ContextoCsv = {
  hoy: '2026-12-16',
  clases: ['Esgrima lunes', 'Esgrima jueves'],
  correosExistentes: ['ya@existe.es'],
}
const ok = { nombre: 'Ana Pérez', correo: 'ana@correo.es', nacimiento: '2000-05-01' }

describe('validarFilasAlumnos (R5, R6)', () => {
  it('acepta una fila con las columnas obligatorias', () => {
    const r = validarFilasAlumnos([ok], ctx)
    expect(r.filas[0].errores).toEqual([])
    expect(r.validas).toEqual([
      {
        nombre: 'Ana Pérez',
        correo: 'ana@correo.es',
        nacimiento: '2000-05-01',
        telefono: '',
        clases: [],
      },
    ])
  })

  it('exige nombre, correo y nacimiento', () => {
    const r = validarFilasAlumnos([{ nombre: '', correo: '', nacimiento: '' }], ctx)
    expect(r.filas[0].errores).toEqual([
      'Falta el nombre.',
      'Falta el correo.',
      'Falta la fecha de nacimiento.',
    ])
    expect(r.validas).toHaveLength(0)
  })

  it('rechaza correo mal formado y fecha inválida o futura', () => {
    const r = validarFilasAlumnos(
      [
        { ...ok, correo: 'ana@' },
        { ...ok, correo: 'b@b.es', nacimiento: '01/05/2000' },
        { ...ok, correo: 'c@c.es', nacimiento: '2027-01-01' },
      ],
      ctx,
    )
    expect(r.filas[0].errores).toContain('El correo no es válido.')
    expect(r.filas[1].errores).toContain('La fecha debe ser AAAA-MM-DD y no futura.')
    expect(r.filas[2].errores).toContain('La fecha debe ser AAAA-MM-DD y no futura.')
  })

  it('detecta correos repetidos en el archivo y ya existentes (ignorando mayúsculas)', () => {
    const r = validarFilasAlumnos(
      [ok, { ...ok, nombre: 'Otra', correo: 'ANA@correo.es' }, { ...ok, correo: 'Ya@Existe.es' }],
      ctx,
    )
    expect(r.filas[0].errores).toEqual([])
    expect(r.filas[1].errores).toContain('El correo está repetido en el archivo.')
    expect(r.filas[2].errores).toContain('Ya existe una cuenta con ese correo.')
    expect(r.validas).toHaveLength(1)
  })

  it('reconoce las clases separadas por ";" y avisa de las inexistentes', () => {
    const r = validarFilasAlumnos(
      [
        { ...ok, clases: 'Esgrima lunes; esgrima jueves' },
        { ...ok, correo: 'b@b.es', clases: 'Esgrima lunes;Yoga' },
      ],
      ctx,
    )
    expect(r.validas[0].clases).toEqual(['Esgrima lunes', 'Esgrima jueves'])
    expect(r.filas[1].errores).toContain('La clase "Yoga" no existe.')
  })

  it('el menor de 18 necesita tutor y consentimiento (R5)', () => {
    const menor = { ...ok, nacimiento: '2012-04-20' }
    const sin = validarFilasAlumnos([menor], ctx)
    expect(sin.filas[0].errores).toEqual([
      'Falta el nombre del tutor.',
      'Falta el contacto del tutor.',
      'Falta el consentimiento del tutor.',
    ])
    const con = validarFilasAlumnos(
      [{ ...menor, tutor_nombre: 'Marta', tutor_contacto: '600', tutor_consentimiento: 'Sí' }],
      ctx,
    )
    expect(con.filas[0].errores).toEqual([])
    expect(con.validas[0].tutor).toEqual({ nombre: 'Marta', contacto: '600', consentimiento: true })
  })

  it('el adulto no necesita tutor y el teléfono es opcional', () => {
    const r = validarFilasAlumnos([{ ...ok, telefono: '600123123' }], ctx)
    expect(r.validas[0].telefono).toBe('600123123')
    expect(r.validas[0].tutor).toBeUndefined()
  })

  it('numera las filas desde la 2 (la 1 es la cabecera) y resume', () => {
    const r = validarFilasAlumnos([ok, { ...ok, correo: 'mal' }], ctx)
    expect(r.filas.map((f) => f.fila)).toEqual([2, 3])
    expect(r.resumen).toEqual({ total: 2, validas: 1, conErrores: 1 })
  })
})
