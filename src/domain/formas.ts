import type { EstadoAsistencia, TipoAsistencia } from './lista'
import { suscripcionEnSemana, type Matricula } from './suscripcion'

/** Formas que un alumno puede cursar (spec 009). `Ypsilon` cierra las básicas. */
export const FORMAS = [
  'F1',
  'F2',
  'Ypsilon',
  'F3L',
  'F4L',
  'F5L',
  'F3S',
  'F4S',
  'F5S',
  'F3D',
  'F4D',
  'F5D',
] as const
export type Forma = (typeof FORMAS)[number]

export const RANGOS = ['novizzio', 'iniziato', 'academico', 'cavaliere'] as const
export type Rango = (typeof RANGOS)[number]

export const RANGO_ETIQUETA: Record<Rango, string> = {
  novizzio: 'Novizzio',
  iniziato: 'Iniziato',
  academico: 'Academico',
  cavaliere: 'Cavaliere',
}

export type Arma = 'L' | 'S' | 'D'
export const ARMA_ETIQUETA: Record<Arma, string> = {
  L: 'Sable largo',
  S: 'Bastón',
  D: 'Dagas',
}

/** Arma de una forma avanzada; las básicas no tienen. */
export function armaDe(forma: Forma): Arma | null {
  const ultima = forma.slice(-1)
  return forma.startsWith('F') &&
    forma.length === 3 &&
    (ultima === 'L' || ultima === 'S' || ultima === 'D')
    ? (ultima as Arma)
    : null
}

const PREDECESOR: Partial<Record<Forma, Forma>> = {
  F2: 'F1',
  Ypsilon: 'F2',
  F3L: 'Ypsilon',
  F4L: 'F3L',
  F5L: 'F4L',
  F4S: 'F3S',
  F5S: 'F4S',
  F4D: 'F3D',
  F5D: 'F4D',
}

const ARMAS_NUEVAS: Forma[] = ['F3S', 'F3D']
const AVANZADAS_L: Forma[] = ['F3L', 'F4L', 'F5L']

const orden = (f: Forma) => FORMAS.indexOf(f)

/** Formas que cursa un alumno, ordenadas; sin ninguna registrada cursa F1 (R1). */
export function formasDe(formas: readonly Forma[]): Forma[] {
  return formas.length === 0 ? ['F1'] : [...formas].sort((a, b) => orden(a) - orden(b))
}

/** Motivo por el que `destino` no es válido para esas formas, o null si lo es (R2 a R5). */
export function motivoAscensoInvalido(formas: readonly Forma[], destino: Forma): string | null {
  const actuales = formasDe(formas)
  if (actuales.includes(destino)) return 'Ya cursa esa forma.'
  const previa = PREDECESOR[destino]
  if (previa) {
    return actuales.includes(previa) ? null : `Antes tiene que cursar ${previa}.`
  }
  if (ARMAS_NUEVAS.includes(destino)) {
    if (!actuales.some((f) => AVANZADAS_L.includes(f))) {
      return 'Tiene que terminar Ypsilon antes de añadir un arma.'
    }
    const arma = armaDe(destino)
    return actuales.some((f) => armaDe(f) === arma) ? 'Ya cursa esa arma.' : null
  }
  return 'Esa forma no se puede proponer.'
}

/** Formas a las que puede ascender ahora, en el orden de `FORMAS` salvo las armas nuevas al final. */
export function ascensosPosibles(formas: readonly Forma[]): Forma[] {
  const validas = FORMAS.filter((f) => motivoAscensoInvalido(formas, f) === null)
  const avance = validas.filter((f) => !ARMAS_NUEVAS.includes(f))
  const nuevas = validas.filter((f) => ARMAS_NUEVAS.includes(f))
  return [...avance, ...nuevas]
}

/** Formas resultantes de aprobar `destino`: sustituye a su predecesor o añade el arma. */
export function aplicarAscenso(formas: readonly Forma[], destino: Forma): Forma[] {
  const motivo = motivoAscensoInvalido(formas, destino)
  if (motivo) throw new Error(motivo)
  const previa = PREDECESOR[destino]
  return formasDe([...formasDe(formas).filter((f) => f !== previa), destino])
}

export function siguienteRango(rango: Rango): Rango | null {
  return RANGOS[RANGOS.indexOf(rango) + 1] ?? null
}

export type FilaForma = {
  alumnoId: string
  claseId: string
  fecha: string
  tipo: TipoAsistencia
  estado: EstadoAsistencia
  conAviso: boolean
}

export type AsistenciaForma = {
  forma: Forma
  /** Alumnos matriculados en clases de esa forma que la cursan. */
  apuntados: number
  contables: number
  asistidas: number
  /** 0-100, o null sin sesiones contables (CA12). */
  porcentaje: number | null
}

/**
 * Asistencia de cada forma (R13, R14): presentes entre sesiones contables de los alumnos apuntados
 * a clases de esa forma que la cursan. Con y sin aviso restan igual; las recuperaciones y las clases
 * sin forma no cuentan.
 */
export function asistenciaPorForma(e: {
  filas: readonly FilaForma[]
  matriculas: readonly (Matricula & { alumnoId: string })[]
  claseDe: ReadonlyMap<string, Forma | null>
  formasAlumno: ReadonlyMap<string, readonly Forma[]>
}): AsistenciaForma[] {
  const cursa = (alumnoId: string, forma: Forma) =>
    formasDe(e.formasAlumno.get(alumnoId) ?? []).includes(forma)
  const resultado = new Map<
    Forma,
    { apuntados: Set<string>; contables: number; asistidas: number }
  >()
  const de = (forma: Forma) => {
    let r = resultado.get(forma)
    if (!r) {
      r = { apuntados: new Set(), contables: 0, asistidas: 0 }
      resultado.set(forma, r)
    }
    return r
  }

  for (const m of e.matriculas) {
    const forma = e.claseDe.get(m.claseId)
    if (forma && cursa(m.alumnoId, forma)) de(forma).apuntados.add(m.alumnoId)
  }
  for (const f of e.filas) {
    if (f.tipo !== 'regular') continue
    const forma = e.claseDe.get(f.claseId)
    if (!forma || !cursa(f.alumnoId, forma)) continue
    const matriculado = suscripcionEnSemana(
      e.matriculas.filter((m) => m.alumnoId === f.alumnoId && m.claseId === f.claseId),
      f.fecha,
    )
    if (!matriculado) continue
    const r = de(forma)
    r.contables += 1
    if (f.estado === 'presente') r.asistidas += 1
  }

  return [...resultado.entries()]
    .sort(([a], [b]) => orden(a) - orden(b))
    .map(([forma, r]) => ({
      forma,
      apuntados: r.apuntados.size,
      contables: r.contables,
      asistidas: r.asistidas,
      porcentaje: r.contables === 0 ? null : (r.asistidas / r.contables) * 100,
    }))
}

/** Conjunto de formas que un alumno puede tener a la vez (el servidor repite la regla). */
export function conjuntoFormasValido(formas: readonly Forma[]): boolean {
  if (formas.length === 0 || new Set(formas).size !== formas.length) return false
  const hayBasica = formas.some((f) => armaDe(f) === null)
  if (hayBasica) return formas.length === 1
  const cuenta = (a: Arma) => formas.filter((f) => armaDe(f) === a).length
  return cuenta('L') === 1 && cuenta('S') <= 1 && cuenta('D') <= 1
}
