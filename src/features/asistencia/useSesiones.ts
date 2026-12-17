import { useEffect, useState } from 'react'
import type { Forma } from '../../domain/formas'
import { supabase } from '../../lib/supabase/cliente'

export type SesionFila = {
  id: string
  fecha: string
  hora: string
  estado: string
  clase: string
  forma: Forma | null
}

/** Sesiones entre dos fechas (ambas incluidas), con el nombre y la forma de su clase. RLS decide cuáles ve cada rol. */
export function useSesiones(desde: string, hasta: string) {
  const [filas, setFilas] = useState<SesionFila[]>([])
  const [cargando, setCargando] = useState(true)

  useEffect(() => {
    let vigente = true
    setCargando(true)
    void (async () => {
      const s = await supabase
        .from('sesiones')
        .select('id, fecha, hora, estado, clase_id')
        .gte('fecha', desde)
        .lte('fecha', hasta)
        .order('fecha', { ascending: false })
        .order('hora', { ascending: false })
        .limit(300)
      const ids = [...new Set((s.data ?? []).map((x) => x.clase_id))]
      const c = ids.length
        ? await supabase.from('clases').select('id, nombre, forma').in('id', ids)
        : { data: [] as { id: string; nombre: string; forma: Forma | null }[] }
      const clase = new Map((c.data ?? []).map((x) => [x.id, x]))
      if (!vigente) return
      setFilas(
        (s.data ?? []).map((x) => ({
          id: x.id,
          fecha: x.fecha,
          hora: x.hora.slice(0, 5),
          estado: x.estado,
          clase: clase.get(x.clase_id)?.nombre ?? 'Clase',
          forma: clase.get(x.clase_id)?.forma ?? null,
        })),
      )
      setCargando(false)
    })()
    return () => {
      vigente = false
    }
  }, [desde, hasta])

  return { filas, cargando }
}
