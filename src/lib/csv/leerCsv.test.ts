import { describe, expect, it } from 'vitest'
import { leerCsv } from './leerCsv'

describe('leerCsv', () => {
  it('lee cabeceras con acentos, mayúsculas y BOM', () => {
    const r = leerCsv('\uFEFFNombre,Correo,Nacimiento,Teléfono\nAna,ana@a.es,2000-01-01,600\n')
    expect(r.faltan).toEqual([])
    expect(r.filas).toEqual([
      { nombre: 'Ana', correo: 'ana@a.es', nacimiento: '2000-01-01', telefono: '600' },
    ])
  })

  it('acepta punto y coma como separador y salta líneas vacías', () => {
    const r = leerCsv('nombre;correo;nacimiento\nAna;ana@a.es;2000-01-01\n\n')
    expect(r.filas).toHaveLength(1)
  })

  it('avisa de las columnas obligatorias que faltan', () => {
    expect(leerCsv('nombre,telefono\nAna,600').faltan).toEqual(['correo', 'nacimiento'])
  })
})
