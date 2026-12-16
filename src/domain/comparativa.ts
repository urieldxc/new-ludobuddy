import type { ResumenAlumno } from './dashboard'

export type ResumenAcademia = {
  academiaId: string
  alumnos: number
  /** Alumnos con sesiones contables: los únicos que entran en el porcentaje medio. */
  conDatos: number
  /** Media de los porcentajes de los alumnos con datos, o null si ninguno tiene. */
  porcentajeMedio: number | null
  ausenciasConAviso: number
  ausenciasSinAviso: number
  saldoTotal: number
  /** Recuperables pendientes: suma de los saldos positivos (R9). */
  recuperablesPendientes: number
}

/** Comparativa del Rector entre academias para un mismo periodo (spec 004, HU5). */
export function compararAcademias(
  filas: readonly { academiaId: string; resumen: ResumenAlumno }[],
): ResumenAcademia[] {
  const grupos = new Map<string, ResumenAlumno[]>()
  for (const f of filas) grupos.set(f.academiaId, [...(grupos.get(f.academiaId) ?? []), f.resumen])
  return [...grupos].map(([academiaId, rs]) => {
    const conPorcentaje = rs.flatMap((x) => (x.porcentaje === null ? [] : [x.porcentaje]))
    return {
      academiaId,
      alumnos: rs.length,
      conDatos: conPorcentaje.length,
      porcentajeMedio: conPorcentaje.length
        ? conPorcentaje.reduce((s, p) => s + p, 0) / conPorcentaje.length
        : null,
      ausenciasConAviso: rs.reduce((s, x) => s + x.ausenciasConAviso, 0),
      ausenciasSinAviso: rs.reduce((s, x) => s + x.ausenciasSinAviso, 0),
      saldoTotal: rs.reduce((s, x) => s + x.saldo, 0),
      recuperablesPendientes: rs.reduce((s, x) => s + Math.max(0, x.saldo), 0),
    }
  })
}
