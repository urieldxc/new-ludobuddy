import { ZONA_HORARIA } from './constantes'
import type { TipoReporte } from './plantillas'

export type CabeceraReporte = {
  academia: string
  ambito: string
  periodo: string
  rango: string
  generadoEn: string
}

const aFecha = (f: string) => f.split('-').reverse().join('/')

const partes = (d: Date) =>
  Object.fromEntries(
    new Intl.DateTimeFormat('es-ES', {
      timeZone: ZONA_HORARIA,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    })
      .formatToParts(d)
      .map((p) => [p.type, p.value]),
  ) as Record<'year' | 'month' | 'day' | 'hour' | 'minute', string>

/**
 * Datos de cabecera que todo reporte indica (spec 006: R4, CA5): academia, ámbito, periodo, rango de
 * fechas y fecha y hora de generación (Europa/Madrid). Sin rango se usa el del periodo.
 */
export function cabeceraReporte(e: {
  academia: string
  ambito: string
  periodo: { nombre: string; inicio: string; fin: string }
  desde?: string
  hasta?: string
  generado: Date
}): CabeceraReporte {
  const p = partes(e.generado)
  return {
    academia: e.academia,
    ambito: e.ambito,
    periodo: e.periodo.nombre,
    rango: `${aFecha(e.desde ?? e.periodo.inicio)} – ${aFecha(e.hasta ?? e.periodo.fin)}`,
    generadoEn: `${p.day}/${p.month}/${p.year} ${p.hour}:${p.minute}`,
  }
}

const slug = (t: string) =>
  t
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')

/** Nombre automático del archivo exportado (R7): tipo, ámbito, rango y momento de generación. */
export function nombreArchivo(e: {
  tipo: TipoReporte
  ambito: string
  desde?: string
  hasta?: string
  generado: Date
  extension: 'csv' | 'pdf'
}): string {
  const p = partes(e.generado)
  const momento = `${p.year}${p.month}${p.day}-${p.hour}${p.minute}`
  const trozos = [slug(e.tipo), slug(e.ambito), e.desde, e.hasta, momento].filter(Boolean)
  return `${trozos.join('_')}.${e.extension}`
}
