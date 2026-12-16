import { describe, expect, it } from 'vitest'
import { documentoPdf } from './pdf'

const cabecera = {
  academia: 'La orden del fuego',
  ambito: 'Clase Esgrima lunes',
  periodo: '2026-2027',
  rango: '01/10/2026 – 31/10/2026',
  generadoEn: '16/12/2026 11:30',
}
const columnas = [
  { clave: 'nombre', etiqueta: 'Nombre' },
  { clave: 'estado', etiqueta: 'Estado' },
]

const texto = (x: unknown): string => JSON.stringify(x)

describe('documentoPdf (R6, CA5)', () => {
  it('muestra la marca, el título, la academia, el ámbito, el periodo, el rango y la fecha de generación', () => {
    const d = documentoPdf('Asistencia de la clase', cabecera, columnas, [
      { nombre: 'Ana', estado: 'Presente' },
    ])
    const t = texto(d.content)
    for (const s of [
      'Ludosport',
      'Asistencia de la clase',
      'La orden del fuego',
      'Clase Esgrima lunes',
      '2026-2027',
      '01/10/2026 – 31/10/2026',
      '16/12/2026 11:30',
    ]) {
      expect(t).toContain(s)
    }
  })

  it('la tabla lleva los encabezados y una fila por registro, solo con las columnas dadas', () => {
    const d = documentoPdf('X', cabecera, columnas, [
      { nombre: 'Ana', estado: 'Presente', secreto: 'no' },
      { nombre: 'Bea', estado: 'Ausente' },
    ])
    const tabla = d.content.find((c) => 'table' in c) as {
      table: { body: unknown[][]; headerRows: number }
    }
    expect(tabla.table.headerRows).toBe(1)
    expect(tabla.table.body).toHaveLength(3)
    expect(texto(tabla.table.body[0])).toContain('Nombre')
    expect(texto(tabla.table.body)).not.toContain('no"')
  })

  it('celdas vacías, números y booleanos salen como texto legible', () => {
    const d = documentoPdf(
      'X',
      cabecera,
      [
        { clave: 'a', etiqueta: 'A' },
        { clave: 'b', etiqueta: 'B' },
        { clave: 'c', etiqueta: 'C' },
      ],
      [{ a: 66.7, b: true, c: null }],
    )
    const tabla = d.content.find((c) => 'table' in c) as { table: { body: { text: string }[][] } }
    expect(tabla.table.body[1].map((c) => c.text)).toEqual(['66,7', 'Sí', ''])
  })

  it('sin filas indica que no hay datos', () => {
    const d = documentoPdf('X', cabecera, columnas, [])
    expect(texto(d.content)).toContain('No hay datos para este reporte')
  })

  it('con muchas columnas la página es apaisada', () => {
    const muchas = Array.from({ length: 8 }, (_, i) => ({ clave: `c${i}`, etiqueta: `C${i}` }))
    expect(documentoPdf('X', cabecera, muchas, []).pageOrientation).toBe('landscape')
    expect(documentoPdf('X', cabecera, columnas, []).pageOrientation).toBe('portrait')
  })

  it('el pie numera las páginas', () => {
    const d = documentoPdf('X', cabecera, columnas, [])
    expect(d.footer(2, 5)).toMatchObject({ text: 'Página 2 de 5' })
  })
})
