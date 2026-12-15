import { describe, expect, it } from 'vitest'
import { leerConfigSupabase } from './config'

describe('leerConfigSupabase', () => {
  it('devuelve la URL y la clave cuando están definidas', () => {
    const cfg = leerConfigSupabase({
      VITE_SUPABASE_URL: 'https://abc.supabase.co',
      VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_x',
    })
    expect(cfg).toEqual({ url: 'https://abc.supabase.co', clave: 'sb_publishable_x' })
  })
  it('falla con un mensaje claro si falta la URL', () => {
    expect(() => leerConfigSupabase({ VITE_SUPABASE_PUBLISHABLE_KEY: 'k' })).toThrow(
      /VITE_SUPABASE_URL/,
    )
  })
  it('falla si falta la clave', () => {
    expect(() => leerConfigSupabase({ VITE_SUPABASE_URL: 'https://abc.supabase.co' })).toThrow(
      /VITE_SUPABASE_PUBLISHABLE_KEY/,
    )
  })
  it('rechaza una clave service_role por seguridad', () => {
    expect(() =>
      leerConfigSupabase({
        VITE_SUPABASE_URL: 'https://abc.supabase.co',
        VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_secret_abc',
      }),
    ).toThrow(/secreta|service_role/i)
  })
})
