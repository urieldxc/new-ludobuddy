import { describe, expect, it } from 'vitest'
import { generarCsv } from './csv'

const cols = [
  { clave: 'nombre', etiqueta: 'Nombre' },
  { clave: 'estado', etiqueta: 'Estado' },
]

describe('generarCsv (CA4, R4)', () => {
  it('empieza con BOM UTF-8 y una cabecera con las etiquetas en español', () => {
    const csv = generarCsv(cols, [])
    expect(csv.charCodeAt(0)).toBe(0xfeff)
    expect(csv.slice(1)).toBe('Nombre;Estado')
  })

  it('usa ; como separador y CRLF entre filas, y respeta acentos y ñ', () => {
    const csv = generarCsv(cols, [
      { nombre: 'Íñigo Peña', estado: 'Presente' },
      { nombre: 'Ana', estado: 'Ausente' },
    ])
    expect(csv.slice(1)).toBe('Nombre;Estado\r\nÍñigo Peña;Presente\r\nAna;Ausente')
  })

  it('entrecomilla valores con ; comillas o saltos de línea y duplica las comillas', () => {
    const csv = generarCsv(cols, [{ nombre: 'Gil; "el Rápido"', estado: 'línea1\nlínea2' }])
    expect(csv.slice(1).split('\r\n')[1]).toBe('"Gil; ""el Rápido""";"línea1\nlínea2"')
  })

  it('una coma sola no obliga a entrecomillar', () => {
    expect(generarCsv(cols, [{ nombre: 'Gil, Luis', estado: 'x' }]).slice(1)).toContain(
      '\r\nGil, Luis;x',
    )
  })

  it('neutraliza valores de texto que Excel interpretaría como fórmula', () => {
    for (const peligroso of ['=SUMA(A1)', '+34600', '-2+3', '@cmd', '\tx', '\rx']) {
      const fila = generarCsv(cols, [{ nombre: peligroso, estado: 'x' }])
        .slice(1)
        .split('\r\n')[1]
      expect(fila.replace(/^"/, '').startsWith("'")).toBe(true)
    }
  })

  it('no altera los números, ni los negativos', () => {
    const csv = generarCsv([{ clave: 'saldo', etiqueta: 'Saldo' }], [{ saldo: -1 }, { saldo: 0 }])
    expect(csv.slice(1)).toBe('Saldo\r\n-1\r\n0')
  })

  it('los decimales llevan coma, como espera Excel en español', () => {
    expect(generarCsv([{ clave: 'p', etiqueta: 'P' }], [{ p: 66.67 }]).slice(1)).toBe('P\r\n66,67')
  })

  it('los booleanos salen como Sí y No y los vacíos como celda vacía', () => {
    const c = [
      { clave: 'a', etiqueta: 'A' },
      { clave: 'b', etiqueta: 'B' },
      { clave: 'c', etiqueta: 'C' },
    ]
    expect(generarCsv(c, [{ a: true, b: false, c: null }]).slice(1)).toBe('A;B;C\r\nSí;No;')
  })

  it('solo incluye las columnas dadas, en su orden, y deja vacía la que falta', () => {
    const csv = generarCsv(
      [
        { clave: 'estado', etiqueta: 'Estado' },
        { clave: 'nombre', etiqueta: 'Nombre' },
      ],
      [{ nombre: 'Ana', secreto: 'no debe salir' }],
    )
    expect(csv.slice(1)).toBe('Estado;Nombre\r\n;Ana')
    expect(csv).not.toContain('no debe salir')
  })
})

describe('generarCsv con cabecera (R4)', () => {
  it('antepone las líneas de cabecera y una línea en blanco antes de la tabla', () => {
    const csv = generarCsv(cols, [{ nombre: 'Ana', estado: 'Presente' }], {
      cabecera: [
        ['Academia', 'La orden del fuego'],
        ['Rango', '01/10/2026 – 31/10/2026'],
      ],
    })
    expect(csv.slice(1)).toBe(
      'Academia;La orden del fuego\r\nRango;01/10/2026 – 31/10/2026\r\n\r\nNombre;Estado\r\nAna;Presente',
    )
  })

  it('la cabecera también neutraliza fórmulas', () => {
    const csv = generarCsv(cols, [], { cabecera: [['Ámbito', '=CMD()']] })
    expect(csv.slice(1).split('\r\n')[0]).toBe("Ámbito;'=CMD()")
  })
})
