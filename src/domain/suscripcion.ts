import type { Periodo } from './sesiones'

/**
 * Matrícula de un alumno en una clase (spec 002, R2).
 * Los cambios rigen por semanas completas, de lunes a domingo (RN27, CA5):
 * - `desde`: cuenta desde la semana que contiene esa fecha.
 * - `hasta`: deja de contar desde la semana que contiene esa fecha (esa semana ya no cuenta).
 */
export type Matricula = {
  claseId: string
  desde: string
  hasta?: string | null
}

const FECHA = /^(\d{4})-(\d{2})-(\d{2})$/
const DIA_MS = 24 * 60 * 60 * 1000

function aUtc(fecha: string): number {
  const m = FECHA.exec(fecha)
  if (!m) throw new Error(`Fecha con formato inválido (se espera AAAA-MM-DD): ${fecha}`)
  return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]))
}

/** Lunes (AAAA-MM-DD) de la semana que contiene la fecha. */
export function inicioDeSemana(fecha: string): string {
  const ms = aUtc(fecha)
  const diaIso = new Date(ms).getUTCDay() === 0 ? 7 : new Date(ms).getUTCDay()
  return new Date(ms - (diaIso - 1) * DIA_MS).toISOString().slice(0, 10)
}

/** N: clases distintas en las que el alumno está matriculado la semana de `fecha` (R2). */
export function suscripcionEnSemana(matriculas: readonly Matricula[], fecha: string): number {
  const semana = inicioDeSemana(fecha)
  const activas = new Set<string>()
  for (const m of matriculas) {
    const empieza = inicioDeSemana(m.desde) <= semana
    const sigue = !m.hasta || semana < inicioDeSemana(m.hasta)
    if (empieza && sigue) activas.add(m.claseId)
  }
  return activas.size
}

/** N de cada semana del periodo, identificada por su lunes. */
export function suscripcionPorSemana(
  matriculas: readonly Matricula[],
  periodo: Periodo,
): { semana: string; n: number }[] {
  const resultado: { semana: string; n: number }[] = []
  const ultima = inicioDeSemana(periodo.fin)
  for (let ms = aUtc(inicioDeSemana(periodo.inicio)); ms <= aUtc(ultima); ms += 7 * DIA_MS) {
    const semana = new Date(ms).toISOString().slice(0, 10)
    resultado.push({ semana, n: suscripcionEnSemana(matriculas, semana) })
  }
  return resultado
}
