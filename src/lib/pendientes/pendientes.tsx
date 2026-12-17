import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { useLocation } from 'react-router-dom'
import { useAuth } from '../auth/contexto'
import { supabase } from '../supabase/cliente'

type Valor = { total: number; recargar: () => void }
const Contexto = createContext<Valor>({ total: 0, recargar: () => undefined })

/** Total de cosas que el usuario puede aprobar y forma de recalcularlo tras resolver una. */
export function usePendientes(): Valor {
  return useContext(Contexto)
}

/**
 * Cuenta las altas, los cambios de datos y los ascensos pendientes (spec 010, R10). Solo el Dean y el
 * Rector resuelven cosas: para los demás es 0 y no se consulta nada. Cada fila cuenta 1, sin distinguir tipos.
 * Se recalcula al cambiar de pantalla y cuando una pantalla avisa con `recargar`.
 */
export function ProveedorPendientes({ children }: { children: ReactNode }) {
  const { perfil } = useAuth()
  const { pathname } = useLocation()
  const [total, setTotal] = useState(0)
  const gestiona = perfil?.rol === 'dean' || perfil?.rol === 'rector'
  const yo = perfil?.id

  const recargar = useCallback(async () => {
    if (!gestiona || !yo) {
      setTotal(0)
      return
    }
    const [altas, cambios, ascensos] = await Promise.all([
      supabase
        .from('perfiles')
        .select('id', { count: 'exact', head: true })
        .eq('estado', 'pendiente')
        .neq('id', yo),
      supabase
        .from('solicitudes_cambio')
        .select('id', { count: 'exact', head: true })
        .eq('estado', 'pendiente')
        .neq('perfil_id', yo),
      supabase.rpc('ascensos_visibles'),
    ])
    setTotal(
      (altas.count ?? 0) +
        (cambios.count ?? 0) +
        (ascensos.data ?? []).filter((a) => a.estado === 'pendiente').length,
    )
  }, [gestiona, yo])

  useEffect(() => {
    void recargar()
  }, [recargar, pathname])

  return (
    <Contexto.Provider value={{ total, recargar: () => void recargar() }}>
      {children}
    </Contexto.Provider>
  )
}
