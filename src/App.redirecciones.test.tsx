import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'

let rol = 'dean'
vi.mock('./lib/auth/contexto', async (original) => ({
  ...(await original<typeof import('./lib/auth/contexto')>()),
  useAuth: () => ({ perfil: { rol }, cargando: false, sesion: {} }),
}))
vi.mock('./lib/supabase/cliente', () => ({ supabase: {} }))

import { Redirigir } from './App'

afterEach(cleanup)

function Destino() {
  const l = useLocation()
  return <p data-testid="destino">{l.pathname + l.search}</p>
}

function ir(origen: string, a: Parameters<typeof Redirigir>[0]['a'], r = 'dean') {
  rol = r
  render(
    <MemoryRouter initialEntries={[origen]}>
      <Routes>
        <Route path={origen} element={<Redirigir a={a} />} />
        <Route path="*" element={<Destino />} />
      </Routes>
    </MemoryRouter>,
  )
  return screen.getByTestId('destino').textContent
}

describe('Redirigir (spec 010, R2 y CA4)', () => {
  it('un enlace antiguo lleva a su pestaña nueva', () => {
    expect(ir('/festivos', '/clases?pestana=festivos')).toBe('/clases?pestana=festivos')
  })

  it('el destino puede depender del rol: Reportes del profesor y del Dean', () => {
    const reportes = (r: string) =>
      r === 'profesor' ? '/asistencia?pestana=reportes' : '/seguimiento?pestana=reportes'
    expect(ir('/reportes', reportes, 'profesor')).toBe('/asistencia?pestana=reportes')
    cleanup()
    expect(ir('/reportes', reportes, 'dean')).toBe('/seguimiento?pestana=reportes')
  })
})
