import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const rpc = vi.fn()
const tablas: Record<string, unknown[]> = {}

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
    maybeSingle: () => Promise.resolve({ data: (tablas[t] ?? [])[0] ?? null }),
    then: (ok: (v: unknown) => unknown) => Promise.resolve(respuesta).then(ok),
  }
  return c
}

vi.mock('../../lib/supabase/cliente', () => ({
  supabase: {
    from: (t: string) => consulta(t),
    rpc: (n: string, a: unknown) => {
      if (n === 'niveles_visibles')
        return Promise.resolve({ data: tablas.niveles ?? [], error: null })
      return rpc(n, a)
    },
  },
}))
vi.mock('../../lib/auth/contexto', () => ({
  useAuth: () => ({ perfil: { id: 'u1', rol: 'dean', academia_id: 'ac1' } }),
}))
vi.mock('../../ui/useAcademia', () => ({
  useAcademia: () => ({ academiaId: 'ac1', selector: null }),
}))
vi.mock('./CargaCsv', () => ({ CargaCsv: () => <p>Carga CSV</p> }))
vi.mock('./FichaAlumno', () => ({
  FichaAlumno: ({ alumno }: { alumno: { nombre: string } }) => <p>Ficha de {alumno.nombre}</p>,
}))

import { Alumnos } from './Alumnos'

beforeEach(() => {
  rpc.mockReset()
  rpc.mockResolvedValue({ data: null, error: null })
  tablas.perfiles = [
    { id: 'a1', nombre: 'Daniel Gil Herrera', estado: 'activo', academia_id: 'ac1' },
    { id: 'a2', nombre: 'Marta Gil Prieto', estado: 'desactivado', academia_id: 'ac1' },
    { id: 'a3', nombre: 'Paula Romero Vidal', estado: 'activo', academia_id: 'ac1' },
  ]
  tablas.niveles = [
    { alumno_id: 'a1', nombre: 'Daniel Gil Herrera', rango: 'iniziato', formas: ['F4L', 'F3D'] },
    { alumno_id: 'a3', nombre: 'Paula Romero Vidal', rango: 'novizzio', formas: ['F1'] },
  ]
  tablas.clases = []
  tablas.periodos = [{ id: 'p1' }]
})
afterEach(cleanup)

describe('Alumnos (spec 010, R6, R11 y R12)', () => {
  it('lista a los alumnos con su nivel y su estado, también los desactivados (R12)', async () => {
    render(<Alumnos />)
    expect(await screen.findByText('Daniel Gil Herrera')).toBeInTheDocument()
    expect(screen.getByText('F4L')).toBeInTheDocument()
    expect(screen.getByText('Iniziato')).toBeInTheDocument()
    expect(screen.getByText('Marta Gil Prieto')).toBeInTheDocument()
    expect(screen.getByText('Desactivada')).toBeInTheDocument()
    expect(screen.getAllByText('Activa')).toHaveLength(2)
  })

  it('abre la ficha de un alumno y la cierra (CA6)', async () => {
    render(<Alumnos />)
    const u = userEvent.setup()
    await screen.findByText('Daniel Gil Herrera')
    await u.click(screen.getAllByRole('button', { name: 'Ficha' })[0])
    expect(screen.getByText('Ficha de Daniel Gil Herrera')).toBeInTheDocument()
    await u.click(screen.getByRole('button', { name: 'Cerrar ficha' }))
    expect(screen.queryByText('Ficha de Daniel Gil Herrera')).not.toBeInTheDocument()
  })

  it('busca por nombre y filtra por estado a la vez (CA12)', async () => {
    render(<Alumnos />)
    const u = userEvent.setup()
    await screen.findByText('Daniel Gil Herrera')
    await u.type(screen.getByRole('searchbox', { name: 'Buscar por nombre' }), 'gil')
    expect(screen.getByText('Marta Gil Prieto')).toBeInTheDocument()
    expect(screen.queryByText('Paula Romero Vidal')).not.toBeInTheDocument()
    await u.selectOptions(screen.getByLabelText('Estado'), 'activo')
    expect(screen.queryByText('Marta Gil Prieto')).not.toBeInTheDocument()
    expect(screen.getByText('Daniel Gil Herrera')).toBeInTheDocument()
  })

  it('avisa si la búsqueda no encuentra a nadie', async () => {
    render(<Alumnos />)
    await screen.findByText('Daniel Gil Herrera')
    await userEvent.setup().type(screen.getByRole('searchbox'), 'zzz')
    expect(screen.getByText('Ningún alumno coincide con la búsqueda.')).toBeInTheDocument()
  })

  it('desactiva y reactiva cuentas desde la lista', async () => {
    render(<Alumnos />)
    const u = userEvent.setup()
    await screen.findByText('Daniel Gil Herrera')
    const fila = (n: string) => screen.getByText(n).closest('li') as HTMLElement
    await u.click(within(fila('Daniel Gil Herrera')).getByRole('button', { name: 'Desactivar' }))
    expect(rpc).toHaveBeenCalledWith('desactivar_cuenta', { p_id: 'a1' })
    await u.click(within(fila('Marta Gil Prieto')).getByRole('button', { name: 'Reactivar' }))
    expect(rpc).toHaveBeenCalledWith('reactivar_cuenta', { p_id: 'a2' })
  })
})

describe('Alumnos: la importación es secundaria', () => {
  it('la carga CSV está oculta hasta pedirla con el botón', async () => {
    render(<Alumnos />)
    const u = userEvent.setup()
    await screen.findByText('Daniel Gil Herrera')
    expect(screen.queryByText('Carga CSV')).not.toBeInTheDocument()
    await u.click(screen.getByRole('button', { name: 'Importar CSV' }))
    expect(screen.getByText('Carga CSV')).toBeInTheDocument()
    await u.click(screen.getByRole('button', { name: 'Cerrar importación' }))
    expect(screen.queryByText('Carga CSV')).not.toBeInTheDocument()
  })

  it('muestra cuántos alumnos hay y cuántos coinciden con el filtro', async () => {
    render(<Alumnos />)
    await screen.findByText('Daniel Gil Herrera')
    expect(screen.getByText('3 alumnos')).toBeInTheDocument()
    await userEvent.setup().type(screen.getByRole('searchbox'), 'gil')
    expect(screen.getByText('2 de 3 alumnos')).toBeInTheDocument()
  })
})
