import { describe, expect, it } from 'vitest'
import { diferencias, validarCambio, type DatosPersonales } from './cambiosDatos'

const HOY = '2026-12-16'
const ACTUAL: DatosPersonales = {
  nombre: 'Lucía Martín',
  telefono: '600111222',
  nacimiento: '2000-03-05',
}
const validar = (parche: Partial<DatosPersonales>, actual = ACTUAL) =>
  validarCambio(actual, { ...actual, ...parche }, HOY)

describe('validarCambio (spec 008, R1)', () => {
  it('acepta un cambio de nombre, teléfono o fecha de nacimiento', () => {
    expect(validar({ nombre: 'Lucía Pérez' })).toEqual({ ok: true, errores: {} })
    expect(validar({ telefono: '699000111' }).ok).toBe(true)
    expect(validar({ nacimiento: '1999-03-05' }).ok).toBe(true)
  })

  it('no admite un nombre vacío', () => {
    expect(validar({ nombre: '   ' }).errores.nombre).toBeDefined()
  })

  it('no deja borrar el teléfono', () => {
    expect(validar({ telefono: '' }).errores.telefono).toBeDefined()
  })

  it('admite el teléfono vacío si ya lo estaba (altas por CSV)', () => {
    const sinTelefono = { ...ACTUAL, telefono: '' }
    expect(validar({ nombre: 'Lucía Pérez' }, sinTelefono).ok).toBe(true)
  })

  it('no admite una fecha futura, inexistente o mal escrita', () => {
    for (const nacimiento of ['2026-12-17', '2001-02-30', '05/03/2000', '']) {
      expect(validar({ nacimiento }).errores.nacimiento).toBeDefined()
    }
  })

  it('no envía una solicitud sin cambios, aunque sobren espacios', () => {
    const r = validar({ nombre: '  Lucía Martín ' })
    expect(r.ok).toBe(false)
    expect(r.errores.formulario).toBeDefined()
  })
})

describe('diferencias (spec 008, R4)', () => {
  it('lista solo lo que cambia, con el valor actual y el propuesto', () => {
    expect(
      diferencias(ACTUAL, { ...ACTUAL, nombre: ' Lucía Pérez ', nacimiento: '1999-03-05' }),
    ).toEqual([
      { campo: 'nombre', etiqueta: 'Nombre', antes: 'Lucía Martín', despues: 'Lucía Pérez' },
      {
        campo: 'nacimiento',
        etiqueta: 'Fecha de nacimiento',
        antes: '2000-03-05',
        despues: '1999-03-05',
      },
    ])
  })

  it('sin cambios devuelve una lista vacía', () => {
    expect(diferencias(ACTUAL, ACTUAL)).toEqual([])
  })
})
