import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const rpc = vi.fn()
const ultima = vi.fn()
const recargarPerfil = vi.fn()
let rol = 'alumno'

vi.mock('../../lib/supabase/cliente', () => {
  const consulta = {
    select: () => consulta,
    eq: () => consulta,
    order: () => consulta,
    limit: () => consulta,
    maybeSingle: () => ultima(),
  }
  return { supabase: { from: () => consulta, rpc: (...a: unknown[]) => rpc(...a) } }
})
vi.mock('../../lib/auth/contexto', () => ({
  useAuth: () => ({
    perfil: {
      id: 'u1',
      rol,
      nombre: 'Lucía Martín',
      telefono: '600111222',
      nacimiento: '2000-03-05',
    },
    recargarPerfil,
  }),
}))

import { CambioDatos } from './CambioDatos'

const solicitud = (parche: object) => ({
  data: {
    estado: 'pendiente',
    nombre: 'Lucía Pérez',
    telefono: '600111222',
    nacimiento: '2000-03-05',
    motivo: null,
    ...parche,
  },
  error: null,
})

async function cambiarNombre(nombre: string, boton: string) {
  const u = userEvent.setup()
  const campo = await screen.findByLabelText('Nombre')
  await u.clear(campo)
  await u.type(campo, nombre)
  await u.click(screen.getByRole('button', { name: boton }))
}

describe('CambioDatos (spec 008)', () => {
  beforeEach(() => {
    rol = 'alumno'
    rpc.mockReset().mockResolvedValue({ error: null })
    ultima.mockReset().mockResolvedValue({ data: null, error: null })
    recargarPerfil.mockReset()
  })
  afterEach(cleanup)

  it('CA1: envía la solicitud con los datos propuestos', async () => {
    render(<CambioDatos />)
    await cambiarNombre('Lucía Pérez', 'Pedir cambio')
    await waitFor(() =>
      expect(rpc).toHaveBeenCalledWith('solicitar_cambio', {
        p_nombre: 'Lucía Pérez',
        p_telefono: '600111222',
        p_nacimiento: '2000-03-05',
      }),
    )
  })

  it('no envía nada si no hay cambios', async () => {
    render(<CambioDatos />)
    await userEvent.click(await screen.findByRole('button', { name: 'Pedir cambio' }))
    expect(screen.getByRole('alert')).toHaveTextContent('No has cambiado ningún dato.')
    expect(rpc).not.toHaveBeenCalled()
  })

  it('con una pendiente muestra lo propuesto y permite cancelarla', async () => {
    ultima.mockResolvedValue(solicitud({}))
    render(<CambioDatos />)
    expect(await screen.findByText('Lucía Pérez')).toBeInTheDocument()
    expect(screen.queryByLabelText('Nombre')).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Cancelar solicitud' }))
    expect(rpc).toHaveBeenCalledWith('cancelar_cambio')
  })

  it('CA3: si la rechazaron, se ve el motivo y se puede volver a pedir', async () => {
    ultima.mockResolvedValue(solicitud({ estado: 'rechazada', motivo: 'No coincide' }))
    render(<CambioDatos />)
    expect(await screen.findByText(/No coincide/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Pedir cambio' })).toBeInTheDocument()
  })

  it('CA8: el Rector guarda directamente y se recarga su perfil', async () => {
    rol = 'rector'
    render(<CambioDatos />)
    await cambiarNombre('Lucía Pérez', 'Guardar')
    await waitFor(() => expect(recargarPerfil).toHaveBeenCalled())
  })
})
