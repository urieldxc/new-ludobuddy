export type PersonaFiltrable = {
  nombre: string
  estado: string
  academia_id?: string | null
}

export type FiltroPersonas = {
  texto?: string
  /** Vacío o ausente: todos los estados. */
  estado?: string
  /** Vacío o ausente: todas las academias. */
  academiaId?: string
}

/** Minúsculas, sin tildes y sin espacios sobrantes, para comparar nombres. */
export function normalizarTexto(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim()
    .replace(/\s+/g, ' ')
}

/**
 * Personas que cumplen todos los filtros a la vez (spec 010, R11). El texto busca en el nombre:
 * cada palabra escrita tiene que aparecer, en cualquier orden.
 */
export function filtrarPersonas<T extends PersonaFiltrable>(
  personas: readonly T[],
  filtro: FiltroPersonas,
): T[] {
  const palabras = normalizarTexto(filtro.texto ?? '')
    .split(' ')
    .filter(Boolean)
  return personas.filter((p) => {
    if (filtro.estado && p.estado !== filtro.estado) return false
    if (filtro.academiaId && p.academia_id !== filtro.academiaId) return false
    const nombre = normalizarTexto(p.nombre)
    return palabras.every((w) => nombre.includes(w))
  })
}
