import type { EstadoAsistencia, TipoAsistencia } from './lista'
import { calcularSaldo, type Movimiento } from './saldo'
import { suscripcionEnSemana, type Matricula } from './suscripcion'
import type { Periodo } from './sesiones'

export type FilaAsistencia = {
  fecha: string
  claseId: string
  tipo: TipoAsistencia
  estado: EstadoAsistencia
  conAviso: boolean
}

export type MesResumen = {
  mes: string
  suscritas: number
  asistidas: number
  recuperaciones: number
}

export type ResumenAlumno = {
  suscritas: number
  asistidas: number
  /** Porcentaje 0-100, o null si aún no hay sesiones contables (spec 004, CA5). */
  porcentaje: number | null
  ausenciasConAviso: number
  ausenciasSinAviso: number
  generados: number
  usados: number
  saldo: number
  saldoNegativo: boolean
  recuperacionesRealizadas: number
  meses: MesResumen[]
}

export type Rango = { desde?: string; hasta?: string }

/** Filas con fecha entre `desde` y `hasta`, ambas incluidas; cada extremo es opcional. */
export function filtrarPorRango<T extends { fecha: string }>(
  filas: readonly T[],
  desde?: string,
  hasta?: string,
): T[] {
  return filas.filter((f) => (!desde || f.fecha >= desde) && (!hasta || f.fecha <= hasta))
}

const MES_LIBRE = '08'

function mesesDelPeriodo(p: Periodo): string[] {
  const meses: string[] = []
  let [y, m] = p.inicio.split('-').map(Number)
  const [yf, mf] = p.fin.split('-').map(Number)
  while (y < yf || (y === yf && m <= mf)) {
    const mm = String(m).padStart(2, '0')
    if (mm !== MES_LIBRE) meses.push(`${y}-${mm}`)
    m += 1
    if (m > 12) {
      m = 1
      y += 1
    }
  }
  return meses
}

/**
 * Datos del dashboard de un alumno en un periodo (spec 007: R4, CA7, CA10).
 * Una sesión es contable si tiene su lista guardada como clase regular y el alumno estaba
 * matriculado en esa clase esa semana (RN27); las recuperaciones se muestran aparte.
 */
export function resumenAlumno(e: {
  periodo: Periodo
  periodoId: string
  matriculas: readonly Matricula[]
  asistencias: readonly FilaAsistencia[]
  movimientos: readonly Movimiento[]
  /** Rango opcional dentro del periodo (spec 004, HU6). El saldo sigue siendo el del periodo. */
  rango?: Rango
}): ResumenAlumno {
  const desde = e.rango?.desde
  const hasta = e.rango?.hasta
  const delRango = (mes: string) =>
    (!desde || mes >= desde.slice(0, 7)) && (!hasta || mes <= hasta.slice(0, 7))
  const meses = new Map<string, MesResumen>(
    mesesDelPeriodo(e.periodo)
      .filter(delRango)
      .map((mes) => [mes, { mes, suscritas: 0, asistidas: 0, recuperaciones: 0 }]),
  )
  let suscritas = 0
  let asistidas = 0
  let conAviso = 0
  let sinAviso = 0
  let recuperaciones = 0

  for (const a of filtrarPorRango(e.asistencias, desde, hasta)) {
    const mes = meses.get(a.fecha.slice(0, 7))
    if (a.tipo === 'recuperacion') {
      if (a.estado === 'presente') {
        recuperaciones += 1
        if (mes) mes.recuperaciones += 1
      }
      continue
    }
    const matriculado = suscripcionEnSemana(
      e.matriculas.filter((m) => m.claseId === a.claseId),
      a.fecha,
    )
    if (!matriculado) continue
    suscritas += 1
    if (mes) mes.suscritas += 1
    if (a.estado === 'presente') {
      asistidas += 1
      if (mes) mes.asistidas += 1
    } else if (a.conAviso) conAviso += 1
    else sinAviso += 1
  }

  const delPeriodo = e.movimientos.filter((m) => m.periodo === e.periodoId)
  const suma = (...tipos: Movimiento['tipo'][]) =>
    delPeriodo.filter((m) => tipos.includes(m.tipo)).reduce((s, m) => s + m.cantidad, 0)
  const saldo = calcularSaldo(e.movimientos, e.periodoId)

  return {
    suscritas,
    asistidas,
    porcentaje: suscritas === 0 ? null : (asistidas / suscritas) * 100,
    ausenciasConAviso: conAviso,
    ausenciasSinAviso: sinAviso,
    generados: suma('generado', 'concedido'),
    usados: suma('usado'),
    saldo,
    saldoNegativo: saldo < 0,
    recuperacionesRealizadas: recuperaciones,
    meses: [...meses.values()],
  }
}
