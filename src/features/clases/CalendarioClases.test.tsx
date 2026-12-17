import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { CalendarioClases, type ClaseCalendario } from './CalendarioClases'

const consulta = vi.hoisted(() => {
  const cadena: Record<string, unknown> = {}
  for (const m of ['select', 'eq', 'gte', 'lte']) cadena[m] = () => cadena
  cadena.then = (res: (v: unknown) => unknown) => Promise.resolve({ data: [] }).then(res)
  return cadena
})
vi.mock('../../lib/supabase/cliente', () => ({ supabase: { from: () => consulta } }))

afterEach(cleanup)

const clases: ClaseCalendario[] = [
  { id: 'c1', nombre: 'Sable lunes', dia: 1, hora: '18:00:00', forma: 'F4L', activa: true },
  { id: 'c2', nombre: 'Daga miércoles', dia: 3, hora: '19:00:00', forma: null, activa: true },
  { id: 'c3', nombre: 'Clase inactiva', dia: 2, hora: '18:00:00', forma: null, activa: false },
]

function pintar(onEditar = vi.fn()) {
  render(
    <MemoryRouter>
      <CalendarioClases academiaId="a1" clases={clases} onEditar={onEditar} />
    </MemoryRouter>,
  )
  return onEditar
}

describe('CalendarioClases (R1, R7, R8)', () => {
  it('marca las clases activas y no las inactivas (CA1)', async () => {
    pintar()
    await waitFor(() =>
      expect(screen.getByRole('button', { name: /Sable lunes/ })).toBeInTheDocument(),
    )
    expect(screen.getByRole('button', { name: /Daga miércoles/ })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Clase inactiva/ })).not.toBeInTheDocument()
  })

  it('al pulsar una clase ofrece editarla o ver sus sesiones (CA3)', async () => {
    const onEditar = pintar()
    const u = userEvent.setup()
    await u.click(await screen.findByRole('button', { name: /Sable lunes/ }))
    expect(screen.getByRole('link', { name: 'Sesiones' })).toHaveAttribute('href', '/clases/c1')
    await u.click(screen.getByRole('button', { name: 'Editar' }))
    expect(onEditar).toHaveBeenCalledWith('c1')
  })
})
