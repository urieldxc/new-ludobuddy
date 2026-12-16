import { supabase } from '../../lib/supabase/cliente'
import type { FilaAsistencia } from '../../domain/dashboard'
import type { Concesion, FilaSeguimiento } from '../../domain/seguimiento'
import type { Movimiento } from '../../domain/saldo'
import type { Matricula } from '../../domain/suscripcion'

export type FilaRpc = {
  sesion_id: string
  fecha: string
  hora: string
  clase_id: string
  clase: string
  tipo: 'regular' | 'recuperacion'
  estado: 'presente' | 'ausente'
  con_aviso: boolean
  concedido: number
  concedido_por: string | null
}

export type DatosSeguimiento = {
  filas: FilaRpc[]
  asistencias: FilaAsistencia[]
  seguimiento: FilaSeguimiento[]
  concesiones: Concesion[]
  matriculas: Matricula[]
  movimientos: Movimiento[]
}

/** Carga lo necesario para el porcentaje y el seguimiento de ausencias de un alumno en un periodo. */
export async function cargarSeguimiento(
  alumnoId: string,
  periodoId: string,
): Promise<DatosSeguimiento> {
  const r = await supabase.rpc('seguimiento_alumno', { p_alumno: alumnoId, p_periodo: periodoId })
  const filas = ((r.data ?? []) as FilaRpc[]).map((f) => ({ ...f, concedido: Number(f.concedido) }))
  const m = await supabase
    .from('matriculas')
    .select('clase_id, desde, hasta')
    .eq('alumno_id', alumnoId)
  const mv = await supabase
    .from('movimientos_saldo')
    .select('tipo, cantidad, periodo_id')
    .eq('alumno_id', alumnoId)
  return {
    filas,
    asistencias: filas.map((f) => ({
      fecha: f.fecha,
      claseId: f.clase_id,
      tipo: f.tipo,
      estado: f.estado,
      conAviso: f.con_aviso,
    })),
    seguimiento: filas.map((f) => ({
      sesionId: f.sesion_id,
      fecha: f.fecha,
      tipo: f.tipo,
      estado: f.estado,
      conAviso: f.con_aviso,
    })),
    concesiones: filas
      .filter((f) => f.concedido > 0)
      .map((f) => ({
        sesionId: f.sesion_id,
        cantidad: f.concedido,
        concedidoPor: f.concedido_por ?? '',
      })),
    matriculas: (m.data ?? []).map((x) => ({
      claseId: x.clase_id,
      desde: x.desde,
      hasta: x.hasta,
    })),
    movimientos: (mv.data ?? []).map((x) => ({
      tipo: x.tipo,
      cantidad: x.cantidad,
      periodo: x.periodo_id,
    })),
  }
}
