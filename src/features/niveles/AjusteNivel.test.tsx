import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const rpc = vi.fn()
vi.mock('../../lib/supabase/cliente', () => ({
  supabase: { rpc: (...a: unknown[]) => rpc(...a) },
}))

import { AjusteNivel } from './AjusteNivel'

const ALUMNO = {
  alumno_id: 'a1',
  nombre: 'Lucía',
  rango: 'novizzio' as const,
  formas: ['F1' as const],
}

beforeEach(() => {
  rpc.mockReset()
  rpc.mockResolvedValue({ data: null, error: null })
})
afterEach(cleanup)

describe('AjusteNivel (Dean y Rector)', () => {
  it('no deja guardar un conjunto inválido y guarda uno válido (CA7)', async () => {
    const guardado = vi.fn()
    const u = userEvent.setup()
    render(<AjusteNivel alumno={ALUMNO} onGuardado={guardado} />)
    await u.click(screen.getByLabelText('F3L'))
    expect(screen.getByRole('button', { name: 'Guardar ajuste' })).toBeDisabled()
    await u.click(screen.getByLabelText('F1'))
    await u.selectOptions(screen.getByLabelText('Rango'), 'iniziato')
    await u.click(screen.getByRole('button', { name: 'Guardar ajuste' }))
    expect(rpc).toHaveBeenCalledWith('ajustar_nivel', {
      p_alumno: 'a1',
      p_formas: ['F3L'],
      p_rango: 'iniziato',
    })
    await waitFor(() => expect(guardado).toHaveBeenCalled())
  })

  it('si el servidor lo rechaza, lo explica y no avisa de que se guardó', async () => {
    rpc.mockResolvedValue({ data: null, error: { message: 'ASCENSO_INVALIDO' } })
    const guardado = vi.fn()
    const u = userEvent.setup()
    render(<AjusteNivel alumno={ALUMNO} onGuardado={guardado} />)
    await u.click(screen.getByRole('button', { name: 'Guardar ajuste' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('no es válido')
    expect(guardado).not.toHaveBeenCalled()
  })
})
