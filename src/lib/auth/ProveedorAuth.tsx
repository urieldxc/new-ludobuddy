import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '../supabase/cliente'
import { ContextoAuth, type Perfil } from './contexto'

async function leerPerfil(id: string): Promise<Perfil | null> {
  const { data } = await supabase.from('perfiles').select('*').eq('id', id).maybeSingle()
  return data
}

export function ProveedorAuth({ children }: { children: ReactNode }) {
  const [cargando, setCargando] = useState(true)
  const [sesion, setSesion] = useState<Session | null>(null)
  const [perfil, setPerfil] = useState<Perfil | null>(null)

  useEffect(() => {
    let vivo = true
    const aplicar = async (s: Session | null) => {
      const p = s ? await leerPerfil(s.user.id) : null
      if (!vivo) return
      setSesion(s)
      setPerfil(p)
      setCargando(false)
    }
    void supabase.auth.getSession().then(({ data }) => aplicar(data.session))
    const { data } = supabase.auth.onAuthStateChange((evento, s) => {
      // Si el enlace de recuperación cae en otra ruta (p. ej. el Site URL), se lleva a elegir la contraseña.
      if (evento === 'PASSWORD_RECOVERY' && window.location.pathname !== '/nueva-contrasena') {
        window.location.replace('/nueva-contrasena')
        return
      }
      // Se difiere para no bloquear el cliente de Auth con otra llamada dentro del callback.
      setTimeout(() => void aplicar(s), 0)
    })
    return () => {
      vivo = false
      data.subscription.unsubscribe()
    }
  }, [])

  const recargarPerfil = useCallback(async () => {
    if (sesion) setPerfil(await leerPerfil(sesion.user.id))
  }, [sesion])

  const cerrarSesion = useCallback(async () => {
    await supabase.auth.signOut()
  }, [])

  const valor = useMemo(
    () => ({ cargando, sesion, perfil, recargarPerfil, cerrarSesion }),
    [cargando, sesion, perfil, recargarPerfil, cerrarSesion],
  )
  return <ContextoAuth.Provider value={valor}>{children}</ContextoAuth.Provider>
}
