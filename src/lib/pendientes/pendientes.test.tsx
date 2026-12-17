import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

let rol = 'dean'
const cuentas = { perfiles: 1, solicitudes_cambio: 1 }
let ascensos: { estado: string }[] = []
const consultas: string[] = []

function consulta(t: 'perfiles' | 'solicitudes_cambio') {
  consultas.push(t)
  const c = {
    select: () => c,
    eq: () => c,
    neq: () => c,
    then: (ok: (v: unknown) => unknown) =>
      Promise.resolve({ count: cuentas[t], error: null }).then(ok),
  }
  return c
}
vi.mock('../supabase/cliente', () => ({
  supabase: {
    from: (t: 'perfiles' | 'solicitudes_cambio') => consulta(t),
    rpc: () => Promise.resolve({ data: ascensos, error: null }),
  },
}))
vi.mock('../auth/contexto', () => ({
  useAuth: () => ({ perfil: { id: 'yo', rol } }),
}))

import { ContadorPendientes } from '../../ui/ContadorPendientes'
import { ProveedorPendientes, usePendientes } from './pendientes'

function Recargador() {
  const { recargar } = usePendientes()
  return (
    <button type="button" onClick={recargar}>
      recargar
    </button>
  )
}
function pintar() {
  return render(
    <MemoryRouter>
      <ProveedorPendientes>
        <ContadorPendientes />
        <Recargador />
      </ProveedorPendientes>
    </MemoryRouter>,
  )
}

beforeEach(() => {
  rol = 'dean'
  cuentas.perfiles = 1
  cuentas.solicitudes_cambio = 1
  ascensos = [{ estado: 'pendiente' }, { estado: 'aprobada' }]
  consultas.length = 0
})
afterEach(cleanup)

describe('contador de pendientes (spec 010, R10)', () => {
  it('suma altas, cambios de datos y ascensos pendientes (CA10)', async () => {
    pintar()
    expect(await screen.findByLabelText('3 pendientes')).toHaveTextContent('3')
  })

  it('solo cuenta los ascensos pendientes, no los resueltos', async () => {
    cuentas.perfiles = 0
    cuentas.solicitudes_cambio = 0
    ascensos = [{ estado: 'aprobada' }, { estado: 'rechazada' }, { estado: 'pendiente' }]
    pintar()
    expect(await screen.findByLabelText('1 pendiente')).toBeInTheDocument()
  })

  it('sin nada pendiente no muestra número (CA11)', async () => {
    cuentas.perfiles = 0
    cuentas.solicitudes_cambio = 0
    ascensos = []
    pintar()
    await waitFor(() => expect(consultas.length).toBeGreaterThan(0))
    expect(screen.queryByText('0')).not.toBeInTheDocument()
    expect(screen.queryByLabelText(/pendiente/)).not.toBeInTheDocument()
  })

  it('el profesor no resuelve nada: ni cuenta ni consulta', () => {
    rol = 'profesor'
    pintar()
    expect(screen.queryByLabelText(/pendiente/)).not.toBeInTheDocument()
    expect(consultas).toEqual([])
  })

  it('se actualiza al recargar tras resolver algo', async () => {
    pintar()
    await screen.findByLabelText('3 pendientes')
    cuentas.perfiles = 0
    ascensos = []
    await userEvent.setup().click(screen.getByRole('button', { name: 'recargar' }))
    expect(await screen.findByLabelText('1 pendiente')).toBeInTheDocument()
  })
})
