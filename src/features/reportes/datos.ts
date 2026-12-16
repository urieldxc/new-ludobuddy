import { supabase } from '../../lib/supabase/cliente'
import { NULO } from '../../lib/supabase/rpc'
import { resumenAlumno, type FilaAsistencia, type ResumenAlumno } from '../../domain/dashboard'

export type PeriodoDatos = { id: string; nombre: string; inicio: string; fin: string }
export type ResumenConAlumno = {
  alumno: { id: string; nombre: string; academiaId: string | null }
  resumen: ResumenAlumno
}

/** Resumen de cada alumno activo del ámbito en un periodo (mismos datos que el dashboard). */
export async function resumenesDelAmbito(
  periodo: PeriodoDatos,
  academiaId: string | null,
  rango: { desde?: string; hasta?: string },
): Promise<ResumenConAlumno[]> {
  let q = supabase
    .from('perfiles')
    .select('id, nombre, academia_id')
    .eq('rol', 'alumno')
    .eq('estado', 'activo')
    .order('nombre')
  if (academiaId) q = q.eq('academia_id', academiaId)
  const alumnos = (await q).data ?? []
  const mat =
    (await supabase.from('matriculas').select('alumno_id, clase_id, desde, hasta')).data ?? []
  const filas =
    (
      await supabase.rpc('dashboard_asistencias', {
        p_periodo: periodo.id,
        p_academia: academiaId ?? NULO,
      })
    ).data ?? []
  const movs =
    (await supabase.from('movimientos_saldo').select('alumno_id, tipo, cantidad, periodo_id'))
      .data ?? []
  return alumnos.map((a) => ({
    alumno: { id: a.id, nombre: a.nombre, academiaId: a.academia_id },
    resumen: resumenAlumno({
      periodo,
      periodoId: periodo.id,
      rango,
      matriculas: mat
        .filter((m) => m.alumno_id === a.id)
        .map((m) => ({ claseId: m.clase_id, desde: m.desde, hasta: m.hasta })),
      asistencias: filas
        .filter((f) => f.alumno_id === a.id)
        .map<FilaAsistencia>((f) => ({
          fecha: f.fecha,
          claseId: f.clase_id,
          tipo: f.tipo as 'regular' | 'recuperacion',
          estado: f.estado as 'presente' | 'ausente',
          conAviso: f.con_aviso,
        })),
      movimientos: movs
        .filter((m) => m.alumno_id === a.id)
        .map((m) => ({ tipo: m.tipo, cantidad: m.cantidad, periodo: m.periodo_id })),
    }),
  }))
}
