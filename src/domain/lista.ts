export type EstadoAsistencia = 'presente' | 'ausente'
export type TipoAsistencia = 'regular' | 'recuperacion'

export type FilaLista = { alumnoId: string; estado: EstadoAsistencia; conAviso: boolean }

const ESTADOS: readonly string[] = ['presente', 'ausente']

/**
 * Lista inicial de una sesión (spec 003, R3): todos los matriculados presentes y los que
 * avisaron, ausentes con aviso. Ignora avisos de quien no está matriculado.
 */
export function listaInicial(
  matriculados: readonly string[],
  avisaron: readonly string[],
): FilaLista[] {
  const avisos = new Set(avisaron)
  return [...new Set(matriculados)].map((alumnoId) =>
    avisos.has(alumnoId)
      ? { alumnoId, estado: 'ausente', conAviso: true }
      : { alumnoId, estado: 'presente', conAviso: false },
  )
}

/**
 * Estado final de un alumno según lo que marca el profesor y si avisó (R2, R11).
 * La marca "con aviso" solo existe en un ausente que avisó; la lista real manda.
 */
export function resolverFila(
  estado: EstadoAsistencia,
  avisoRegistrado: boolean,
): { estado: EstadoAsistencia; conAviso: boolean } {
  return { estado, conAviso: estado === 'ausente' && avisoRegistrado }
}

/** Solo un ausente con aviso en una clase regular genera recuperable (RN23). */
export function generaRecuperable(
  fila: { estado: EstadoAsistencia; conAviso: boolean },
  tipo: TipoAsistencia,
): boolean {
  return tipo === 'regular' && fila.estado === 'ausente' && fila.conAviso
}

/** Comprueba que cada alumno tiene un único estado válido (CA3, RN1). Devuelve los errores. */
export function validarLista(filas: readonly { alumnoId: string; estado: string }[]): string[] {
  const errores: string[] = []
  const vistos = new Set<string>()
  const repetidos = new Set<string>()
  for (const f of filas) {
    if (vistos.has(f.alumnoId) && !repetidos.has(f.alumnoId)) {
      repetidos.add(f.alumnoId)
      errores.push(`El alumno ${f.alumnoId} aparece más de una vez.`)
    }
    vistos.add(f.alumnoId)
    if (!ESTADOS.includes(f.estado)) {
      errores.push(`El estado "${f.estado}" del alumno ${f.alumnoId} no es válido.`)
    }
  }
  return errores
}
