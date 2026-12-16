import { useEffect, useState, type ReactNode } from 'react'
import { supabase } from '../lib/supabase/cliente'
import { useAuth } from '../lib/auth/contexto'
import { Seleccion } from './Campo'

type Academia = { id: string; nombre: string; ciudad: string | null }

/**
 * Academia sobre la que trabaja la pantalla: la del Dean, o la que elija el Rector.
 * Devuelve el selector (solo visible para el Rector) listo para pintar.
 */
export function useAcademia(): { academiaId: string; selector: ReactNode } {
  const { perfil } = useAuth()
  const [academias, setAcademias] = useState<Academia[]>([])
  const [elegida, setElegida] = useState('')
  const esRector = perfil?.rol === 'rector'

  useEffect(() => {
    if (!esRector) return
    void supabase
      .from('academias')
      .select('id, nombre, ciudad')
      .eq('activa', true)
      .order('nombre')
      .then(({ data }) => {
        setAcademias(data ?? [])
        setElegida((actual) => actual || data?.[0]?.id || '')
      })
  }, [esRector])

  const selector = esRector ? (
    <div className="max-w-sm">
      <Seleccion
        id="academia-activa"
        etiqueta="Academia"
        value={elegida}
        onChange={(e) => setElegida(e.target.value)}
      >
        {academias.map((a) => (
          <option key={a.id} value={a.id}>
            {a.nombre}
            {a.ciudad ? ` (${a.ciudad})` : ''}
          </option>
        ))}
      </Seleccion>
    </div>
  ) : null

  return { academiaId: esRector ? elegida : (perfil?.academia_id ?? ''), selector }
}
