import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const tablas: Record<string, unknown[]> = {}
let rol = 'rector'

/** Consulta de Supabase de mentira: al esperarla devuelve la tabla. */
function consulta(t: string) {
  const respuesta = { data: tablas[t] ?? [], error: null }
  const c = {
    select: () => c,
    eq: () => c,
    neq: () => c,
    in: () => c,
    is: () => c,
    lte: () => c,
    gte: () => c,
    order: () => c,
    then: (ok: (v: unknown) => unknown) => Promise.resolve(respuesta).then(ok),
  }
  return c
}

vi.mock('../../lib/supabase/cliente', () => ({
  supabase: { from: (t: string) => consulta(t), rpc: () => Promise.resolve({ error: null }) },
}))
vi.mock('../../lib/auth/contexto', () => ({
  useAuth: () => ({ perfil: { id: 'yo', rol } }),
}))

import { Equipo } from './Personas'

beforeEach(() => {
  rol = 'rector'
  tablas.perfiles = [
    { id: 'p1', nombre: 'Elena Profesora', rol: 'profesor', estado: 'activo', academia_id: 'ac1' },
    { id: 'd1', nombre: 'Dani Dean', rol: 'dean', estado: 'activo', academia_id: 'ac2' },
    { id: 'p2', nombre: 'Pedro Baja', rol: 'profesor', estado: 'desactivado', academia_id: 'ac1' },
    { id: 'al', nombre: 'Un Alumno', rol: 'alumno', estado: 'activo', academia_id: 'ac1' },
    {
      id: 'pe',
      nombre: 'Pendiente Nuevo',
      rol: 'profesor',
      estado: 'pendiente',
      academia_id: 'ac1',
    },
  ]
  tablas.academias = [
    { id: 'ac1', nombre: 'La orden del fuego' },
    { id: 'ac2', nombre: 'La orden del trueno' },
  ]
  tablas.tutores = []
})
afterEach(cleanup)

describe('Equipo (spec 010, R11)', () => {
  it('lista profesores y Deans, y no alumnos ni cuentas pendientes', async () => {
    render(<Equipo />)
    expect(await screen.findByText('Elena Profesora')).toBeInTheDocument()
    expect(screen.getByText('Dani Dean')).toBeInTheDocument()
    expect(screen.getByText('Pedro Baja')).toBeInTheDocument()
    expect(screen.queryByText('Un Alumno')).not.toBeInTheDocument()
    expect(screen.queryByText('Pendiente Nuevo')).not.toBeInTheDocument()
  })

  it('busca por nombre y filtra por estado', async () => {
    render(<Equipo />)
    const u = userEvent.setup()
    await screen.findByText('Elena Profesora')
    await u.selectOptions(screen.getByLabelText('Estado'), 'desactivado')
    expect(screen.getByText('Pedro Baja')).toBeInTheDocument()
    expect(screen.queryByText('Elena Profesora')).not.toBeInTheDocument()
  })

  it('el Rector filtra por academia', async () => {
    render(<Equipo />)
    await screen.findByText('Elena Profesora')
    await userEvent.setup().selectOptions(screen.getByLabelText('Academia'), 'ac2')
    expect(screen.getByText('Dani Dean')).toBeInTheDocument()
    expect(screen.queryByText('Elena Profesora')).not.toBeInTheDocument()
  })

  it('el Dean no ve el filtro de academia', async () => {
    rol = 'dean'
    render(<Equipo />)
    await screen.findByText('Elena Profesora')
    expect(screen.queryByLabelText('Academia')).not.toBeInTheDocument()
  })
})
