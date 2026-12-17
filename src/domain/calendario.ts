/** Fechas y reparto de bloques del calendario semanal (spec 011). Fechas `AAAA-MM-DD`, horas `HH:MM`. */

export const sumarDias = (fecha: string, n: number): string => {
  const d = new Date(`${fecha}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}

/** Lunes de la semana de `fecha` (la semana empieza en lunes). */
export const lunesDe = (fecha: string): string => {
  const dia = (new Date(`${fecha}T00:00:00Z`).getUTCDay() + 6) % 7
  return sumarDias(fecha, -dia)
}

export const diasDeSemana = (lunes: string): string[] =>
  Array.from({ length: 7 }, (_, i) => sumarDias(lunes, i))

export const minutos = (hora: string): number => {
  const [h, m] = hora.split(':')
  return Number(h) * 60 + Number(m)
}

/** Duración fija de un bloque, en minutos. */
export const DURACION = 60

export type Posicion = { col: number; cols: number }

/**
 * Reparte los eventos de un mismo día en columnas para que los que coinciden en el tiempo no se tapen.
 * Cada evento recibe su columna y cuántas columnas tiene su grupo de solapados.
 */
export function solapes<T extends { hora: string }>(eventos: T[]): (T & Posicion)[] {
  const orden = [...eventos].sort((a, b) => minutos(a.hora) - minutos(b.hora))
  const salida: (T & Posicion)[] = []
  let grupo: (T & Posicion)[] = []
  let finGrupo = -1
  const cerrar = () => {
    const cols = Math.max(1, ...grupo.map((e) => e.col + 1))
    for (const e of grupo) e.cols = cols
    salida.push(...grupo)
    grupo = []
  }
  for (const e of orden) {
    const ini = minutos(e.hora)
    if (grupo.length > 0 && ini >= finGrupo) cerrar()
    const ocupadas = new Set(
      grupo.filter((g) => minutos(g.hora) + DURACION > ini).map((g) => g.col),
    )
    let col = 0
    while (ocupadas.has(col)) col++
    grupo.push({ ...e, col, cols: 1 })
    finGrupo = Math.max(finGrupo, ini + DURACION)
  }
  if (grupo.length > 0) cerrar()
  return salida
}
