import Papa from 'papaparse'
import { COLUMNAS_OBLIGATORIAS, type FilaCsv } from '../../domain/csvAlumnos'

const normalizar = (h: string) =>
  h
    .replace(/^\uFEFF/, '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '_')

export type LecturaCsv = { filas: FilaCsv[]; faltan: string[] }

/** Lee el texto de un CSV (coma o punto y coma) y devuelve sus filas con cabeceras normalizadas. */
export function leerCsv(texto: string): LecturaCsv {
  const r = Papa.parse<FilaCsv>(texto, {
    header: true,
    skipEmptyLines: 'greedy',
    transformHeader: normalizar,
  })
  const columnas = r.meta.fields ?? []
  return {
    filas: r.data,
    faltan: COLUMNAS_OBLIGATORIAS.filter((c) => !columnas.includes(c)),
  }
}
