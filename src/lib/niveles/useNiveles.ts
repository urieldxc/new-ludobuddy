import { useCallback, useEffect, useState } from 'react'
import type { Forma, Rango } from '../../domain/formas'
import { supabase } from '../supabase/cliente'

export type Nivel = { nombre: string; formas: Forma[]; rango: Rango }

/** Formas y rango de los alumnos activos que el usuario puede ver, por id de alumno (spec 009). */
export function useNiveles(): { niveles: ReadonlyMap<string, Nivel>; recargar: () => void } {
  const [niveles, setNiveles] = useState<ReadonlyMap<string, Nivel>>(new Map())
  const recargar = useCallback(() => {
    void supabase.rpc('niveles_visibles').then(({ data }) => {
      setNiveles(
        new Map(
          (data ?? []).map((n) => [
            n.alumno_id,
            { nombre: n.nombre, formas: n.formas, rango: n.rango },
          ]),
        ),
      )
    })
  }, [])
  useEffect(() => {
    recargar()
  }, [recargar])
  return { niveles, recargar }
}
