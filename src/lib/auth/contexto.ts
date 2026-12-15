import { createContext, useContext } from 'react'
import type { Session } from '@supabase/supabase-js'
import type { Database } from '../supabase/tipos'

export type Perfil = Database['public']['Tables']['perfiles']['Row']
export type Rol = Database['public']['Enums']['rol_usuario']
export type EstadoCuenta = Database['public']['Enums']['estado_cuenta']

export type EstadoAuth = {
  cargando: boolean
  sesion: Session | null
  perfil: Perfil | null
  recargarPerfil: () => Promise<void>
  cerrarSesion: () => Promise<void>
}

export const ContextoAuth = createContext<EstadoAuth | null>(null)

export function useAuth(): EstadoAuth {
  const c = useContext(ContextoAuth)
  if (!c) throw new Error('useAuth debe usarse dentro de <ProveedorAuth>')
  return c
}
