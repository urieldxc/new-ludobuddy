import { instanteMadrid } from '../lib/tiempo/tiempo'

/** Periodo de fechas AAAA-MM-DD, ambas incluidas. */
export type Periodo = { inicio: string; fin: string }

/** Horario semanal fijo de una clase: día ISO (1 = lunes ... 7 = domingo) y hora HH:mm de Madrid. */
export type HorarioClase = { dia: number; hora: string }

export type SesionGenerada = {
  fecha: string
  hora: string
  /** Instante de inicio (UTC) según la hora de pared de Europa/Madrid (R11). */
  inicio: Date
  /** Las sesiones en festivo nacen canceladas (R7). */
  estado: 'activa' | 'cancelada'
}

/** Mes (1-12) que queda libre cada periodo (RN26). */
const MES_LIBRE = 8

const FECHA = /^(\d{4})-(\d{2})-(\d{2})$/
const HORA = /^([01]\d|2[0-3]):[0-5]\d$/

function aUtc(fecha: string): number {
  const m = FECHA.exec(fecha)
  if (!m) throw new Error(`Fecha con formato inválido (se espera AAAA-MM-DD): ${fecha}`)
  return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]))
}

function aTexto(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10)
}

const DIA_MS = 24 * 60 * 60 * 1000

/**
 * Genera las sesiones de una clase dentro de un periodo (spec 002: R7, R11, CA2).
 * Excluye agosto, marca como canceladas las que caen en festivo y las devuelve ordenadas.
 */
export function generarSesiones(
  clase: HorarioClase,
  periodo: Periodo,
  festivos: readonly string[],
): SesionGenerada[] {
  if (!Number.isInteger(clase.dia) || clase.dia < 1 || clase.dia > 7) {
    throw new Error(`Día de la semana inválido (1-7): ${clase.dia}`)
  }
  if (!HORA.test(clase.hora)) {
    throw new Error(`Hora con formato inválido (se espera HH:mm): ${clase.hora}`)
  }

  const fin = aUtc(periodo.fin)
  const esFestivo = new Set(festivos)
  const sesiones: SesionGenerada[] = []

  for (let ms = aUtc(periodo.inicio); ms <= fin; ms += DIA_MS) {
    const d = new Date(ms)
    const diaIso = d.getUTCDay() === 0 ? 7 : d.getUTCDay()
    if (diaIso !== clase.dia || d.getUTCMonth() + 1 === MES_LIBRE) continue
    const fecha = aTexto(ms)
    sesiones.push({
      fecha,
      hora: clase.hora,
      inicio: instanteMadrid(fecha, clase.hora),
      estado: esFestivo.has(fecha) ? 'cancelada' : 'activa',
    })
  }
  return sesiones
}
