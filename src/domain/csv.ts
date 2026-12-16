export type ColumnaCsv = { clave: string; etiqueta: string }
export type ValorCsv = string | number | boolean | null | undefined

const BOM = '\uFEFF'
const SEPARADOR = ';'
const SALTO = '\r\n'
const INICIO_FORMULA = /^[=+\-@\t\r]/

function formatear(v: ValorCsv): string {
  if (v === null || v === undefined) return ''
  if (typeof v === 'boolean') return v ? 'Sí' : 'No'
  if (typeof v === 'number') return String(v).replace('.', ',')
  // Un texto que empiece por = + - @ lo ejecutaría Excel como fórmula: se neutraliza con una comilla.
  const texto = INICIO_FORMULA.test(v) ? `'${v}` : v
  return /[;"\r\n]/.test(texto) ? `"${texto.replace(/"/g, '""')}"` : texto
}

/**
 * CSV para hojas de cálculo en español (spec 006: R4, CA4): BOM UTF-8 para acentos y ñ, `;` como
 * separador, decimales con coma y encabezados claros. Solo salen las columnas indicadas, en su orden.
 */
export function generarCsv(
  columnas: readonly ColumnaCsv[],
  filas: readonly Record<string, ValorCsv>[],
  opciones: { cabecera?: readonly (readonly [string, string])[] } = {},
): string {
  const cabecera = opciones.cabecera?.length
    ? [...opciones.cabecera.map(([k, v]) => [formatear(k), formatear(v)].join(SEPARADOR)), '']
    : []
  const lineas = [
    ...cabecera,
    columnas.map((c) => formatear(c.etiqueta)).join(SEPARADOR),
    ...filas.map((f) => columnas.map((c) => formatear(f[c.clave])).join(SEPARADOR)),
  ]
  return BOM + lineas.join(SALTO)
}
