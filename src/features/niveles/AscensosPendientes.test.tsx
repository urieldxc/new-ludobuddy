import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const rpc = vi.fn()
vi.mock('../../lib/supabase/cliente', () => ({
  supabase: { rpc: (...a: unknown[]) => rpc(...a) },
}))

import { AscensosPendientes } from './AscensosPendientes'

const PENDIENTE = {
  id: 's1',
  alumno_id: 'a1',
  alumno_nombre: 'Lucía',
  tipo: 'forma',
  forma: 'F2',
  rango: null,
  propuesto_nombre: 'Prof',
  estado: 'pendiente',
  motivo: null,
}

beforeEach(() => {
  rpc.mockReset()
  rpc.mockImplementation((n: string) =>
    Promise.resolve({ data: n === 'ascensos_visibles' ? [PENDIENTE] : null, error: null }),
  )
})
afterEach(cleanup)

describe('AscensosPendientes (Dean y Rector)', () => {
  it('aprueba una propuesta (CA3)', async () => {
    const aviso = vi.fn()
    const u = userEvent.setup()
    render(<AscensosPendientes onCambio={aviso} />)
    await u.click(await screen.findByRole('button', { name: 'Aprobar' }))
    expect(rpc).toHaveBeenCalledWith('aprobar_ascenso', { p_id: 's1' })
    await vi.waitFor(() => expect(aviso).toHaveBeenCalled())
  })

  it('rechaza con motivo (CA4)', async () => {
    const u = userEvent.setup()
    render(<AscensosPendientes />)
    await u.click(await screen.findByRole('button', { name: 'Rechazar' }))
    await u.type(screen.getByLabelText('Motivo (opcional)'), 'Aún no')
    await u.click(screen.getByRole('button', { name: 'Confirmar rechazo' }))
    expect(rpc).toHaveBeenCalledWith('rechazar_ascenso', { p_id: 's1', p_motivo: 'Aún no' })
  })

  it('explica por qué falla una aprobación', async () => {
    const base = rpc.getMockImplementation()!
    rpc.mockImplementation((n: string, ...r: unknown[]) =>
      n === 'aprobar_ascenso'
        ? Promise.resolve({ data: null, error: { message: 'ASCENSO_INVALIDO' } })
        : base(n, ...r),
    )
    const u = userEvent.setup()
    render(<AscensosPendientes />)
    await u.click(await screen.findByRole('button', { name: 'Aprobar' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('no es válido')
  })

  it('sin propuestas lo dice', async () => {
    rpc.mockImplementation(() => Promise.resolve({ data: [], error: null }))
    render(<AscensosPendientes />)
    expect(await screen.findByText('No hay ascensos pendientes.')).toBeInTheDocument()
  })
})
