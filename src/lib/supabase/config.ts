export interface ConfigSupabase {
  url: string
  clave: string
}

type Entorno = Record<string, string | undefined>

/** ¿Es una clave con permisos de servidor (que nunca debe llegar al navegador)? */
function esClaveSecreta(clave: string): boolean {
  if (clave.startsWith('sb_secret_')) return true
  // Claves antiguas (JWT): el rol viaja en el payload.
  const payload = clave.split('.')[1]
  if (!payload) return false
  try {
    const json = JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/')))
    return json.role === 'service_role'
  } catch {
    return false
  }
}

/** Lee y valida la configuración pública de Supabase desde las variables de entorno de Vite. */
export function leerConfigSupabase(env: Entorno): ConfigSupabase {
  const url = env.VITE_SUPABASE_URL
  const clave = env.VITE_SUPABASE_PUBLISHABLE_KEY
  if (!url) throw new Error('Falta VITE_SUPABASE_URL en .env.local')
  if (!clave) throw new Error('Falta VITE_SUPABASE_PUBLISHABLE_KEY en .env.local')
  if (esClaveSecreta(clave)) {
    throw new Error('La clave es secreta (service_role): usa solo la clave publicable/anon.')
  }
  return { url, clave }
}
