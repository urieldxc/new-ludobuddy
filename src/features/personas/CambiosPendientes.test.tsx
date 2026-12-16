import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const rpc = vi.fn()
let tablas: Record<string, unknown[]> = {}
const onResuelto = vi.fn()

vi.mock('../../lib/supabase/cliente', () => ({
  supabase: {
    from: (tabla: string) => {
      const consulta = {
        select: () => consulta,
        eq: () => consulta,
        neq: () => consulta,
        in: () => consulta,
        order: () => consulta,
        then: (ok: (r: unknown) => unknown) =>
          Promise.resolve({ data: tablas[tabla] ?? [], error: null }).then(ok),
      }
      return consulta
    },
    rpc: (...a: unknown[]) => rpc(...a),
  },
}))

import { CambiosPendientes } from './CambiosPendientes'

const pintar = () => render(<CambiosPendientes yoId="yo" onResuelto={onResuelto} />)

describe('CambiosPendientes (spec 008)', () => {
  beforeEach(() => {
    rpc.mockReset().mockResolvedValue({ error: null })
    onResuelto.mockReset()
    tablas = {
      solicitudes_cambio: [
        {
          id: 's1',
          perfil_id: 'a1',
          nombre: 'Lucía Pérez',
          telefono: '600111222',
          nacimiento: '2000-03-05',
        },
      ],
      perfiles: [
        {
          id: 'a1',
          rol: 'alumno',
          nombre: 'Lucía Martín',
          telefono: '600111222',
          nacimiento: '2000-03-05',
        },
      ],
    }
  })
  afterEach(cleanup)

  it('R4: enseña el valor actual y el propuesto solo de lo que cambia', async () => {
    pintar()
    expect(await screen.findByText('Lucía Pérez')).toBeInTheDocument()
    expect(screen.getAllByText('Lucía Martín').length).toBeGreaterThan(0)
    expect(screen.queryByText(/Teléfono/)).not.toBeInTheDocument()
  })

  it('CA2: aprobar llama al servidor y avisa para recargar', async () => {
    pintar()
    await userEvent.click(await screen.findByRole('button', { name: 'Aprobar' }))
    expect(rpc).toHaveBeenCalledWith('aprobar_cambio', { p_id: 's1' })
    await waitFor(() => expect(onResuelto).toHaveBeenCalled())
  })

  it('R5: rechazar envía el motivo', async () => {
    const u = userEvent.setup()
    pintar()
    await u.click(await screen.findByRole('button', { name: 'Rechazar' }))
    await u.type(screen.getByLabelText('Motivo (opcional)'), 'No coincide')
    await u.click(screen.getByRole('button', { name: 'Rechazar cambio' }))
    expect(rpc).toHaveBeenCalledWith('rechazar_cambio', { p_id: 's1', p_motivo: 'No coincide' })
  })

  it('CA9: explica por qué no se puede aprobar un menor sin tutor', async () => {
    rpc.mockResolvedValue({ error: { message: 'MENOR_SIN_TUTOR' } })
    pintar()
    await userEvent.click(await screen.findByRole('button', { name: 'Aprobar' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('no tiene tutor registrado')
  })

  it('sin solicitudes lo dice', async () => {
    tablas = {}
    pintar()
    expect(await screen.findByText('No hay cambios pendientes.')).toBeInTheDocument()
  })
})
