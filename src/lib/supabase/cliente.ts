import { createClient } from '@supabase/supabase-js'
import { leerConfigSupabase } from './config'
import type { Database } from './tipos'

const { url, clave } = leerConfigSupabase(import.meta.env)

/** Cliente único de Supabase para el navegador (solo clave publicable; la seguridad la dan RLS y RPC). */
export const supabase = createClient<Database>(url, clave)
