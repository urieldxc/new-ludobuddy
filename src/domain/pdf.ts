import type { CabeceraReporte } from './cabecera'
import type { ColumnaCsv, ValorCsv } from './csv'

type Celda = { text: string; bold?: boolean; fillColor?: string; color?: string }
type Bloque =
  | { text: string; style?: string; margin?: number[] }
  | {
      table: { headerRows: number; widths: string[]; body: Celda[][] }
      layout: string
    }

export type DocumentoPdf = {
  pageSize: 'A4'
  pageOrientation: 'portrait' | 'landscape'
  pageMargins: number[]
  content: Bloque[]
  footer: (
    pagina: number,
    total: number,
  ) => { text: string; alignment: 'center'; fontSize: number; margin: number[] }
  styles: Record<string, Record<string, unknown>>
  defaultStyle: Record<string, unknown>
}

function aTexto(v: ValorCsv): string {
  if (v === null || v === undefined) return ''
  if (typeof v === 'boolean') return v ? 'Sí' : 'No'
  if (typeof v === 'number') return String(v).replace('.', ',')
  return v
}

/**
 * Definición del PDF (spec 006: R6, CA5): marca y título, cabecera con academia, ámbito, periodo,
 * rango y fecha de generación, y una tabla legible. Sin logo todavía: se usa el nombre en texto.
 */
export function documentoPdf(
  titulo: string,
  cabecera: CabeceraReporte,
  columnas: readonly ColumnaCsv[],
  filas: readonly Record<string, ValorCsv>[],
): DocumentoPdf {
  const datos: [string, string][] = [
    ['Academia', cabecera.academia],
    ['Ámbito', cabecera.ambito],
    ['Periodo', cabecera.periodo],
    ['Rango de fechas', cabecera.rango],
    ['Generado', cabecera.generadoEn],
  ]
  const encabezado: Celda[] = columnas.map((c) => ({
    text: c.etiqueta,
    bold: true,
    fillColor: '#151a33',
    color: '#ffffff',
  }))
  const cuerpo: Celda[][] = filas.map((f) => columnas.map((c) => ({ text: aTexto(f[c.clave]) })))
  return {
    pageSize: 'A4',
    pageOrientation: columnas.length > 6 ? 'landscape' : 'portrait',
    pageMargins: [40, 40, 40, 50],
    content: [
      { text: 'Ludosport', style: 'marca' },
      { text: titulo, style: 'titulo' },
      ...datos.map(([k, v]): Bloque => ({ text: `${k}: ${v}`, style: 'dato' })),
      filas.length === 0
        ? { text: 'No hay datos para este reporte.', margin: [0, 16, 0, 0] }
        : {
            table: {
              headerRows: 1,
              widths: columnas.map(() => '*'),
              body: [encabezado, ...cuerpo],
            },
            layout: 'lightHorizontalLines',
          },
    ].map((b, i, todos) =>
      // La tabla va separada de los datos de cabecera.
      'table' in b && i === todos.length - 1 ? { ...b, margin: [0, 16, 0, 0] } : b,
    ) as Bloque[],
    footer: (pagina, total) => ({
      text: `Página ${pagina} de ${total}`,
      alignment: 'center',
      fontSize: 9,
      margin: [0, 16, 0, 0],
    }),
    styles: {
      marca: { fontSize: 11, bold: true, color: '#4a5170', margin: [0, 0, 0, 4] },
      titulo: { fontSize: 20, bold: true, margin: [0, 0, 0, 10] },
      dato: { fontSize: 10, margin: [0, 0, 0, 2] },
    },
    defaultStyle: { fontSize: 10 },
  }
}
