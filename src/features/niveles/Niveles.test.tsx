import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const rpc = vi.fn()
let rol = 'profesor'

vi.mock('../../lib/supabase/cliente', () => ({
  supabase: { rpc: (...a: unknown[]) => rpc(...a) },
}))
vi.mock('../../lib/auth/contexto', () => ({
  useAuth: () => ({ perfil: { id: 'u1', rol, nombre: 'Yo' } }),
}))

import { Niveles } from './Niveles'

const ALUMNO = {
  alumno_id: 'a1',
  nombre: 'Lucía',
  academia_id: 'x',
  rango: 'novizzio',
  formas: ['F1'],
}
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

function simular(ascensos: object[], alumnos: object[] = [ALUMNO]) {
  rpc.mockImplementation((nombre: string) => {
    if (nombre === 'niveles_visibles') return Promise.resolve({ data: alumnos, error: null })
    if (nombre === 'ascensos_visibles') return Promise.resolve({ data: ascensos, error: null })
    return Promise.resolve({ data: null, error: null })
  })
}

beforeEach(() => {
  rpc.mockReset()
  rol = 'profesor'
})
afterEach(cleanup)

describe('Niveles del profesor', () => {
  it('propone el examen de F2 de un alumno en F1 (CA2)', async () => {
    simular([])
    const u = userEvent.setup()
    render(<Niveles />)
    await u.click(await screen.findByRole('button', { name: 'Proponer' }))
    const examen = await screen.findByLabelText('Examen aprobado por Lucía')
    const opciones = Array.from(examen.querySelectorAll('option')).map((o) => o.textContent)
    expect(opciones).toEqual(['Elige qué ha aprobado', 'Forma F2', 'Rango Iniziato'])
    await u.selectOptions(examen, 'forma:F2')
    await u.click(screen.getByRole('button', { name: 'Enviar a aprobación' }))
    await waitFor(() =>
      expect(rpc).toHaveBeenCalledWith('proponer_ascenso', {
        p_alumno: 'a1',
        p_tipo: 'forma',
        p_forma: 'F2',
        p_rango: undefined,
      }),
    )
  })

  it('explica el error de una propuesta repetida', async () => {
    simular([])
    const base = rpc.getMockImplementation()!
    rpc.mockImplementation((n: string, ...r: unknown[]) =>
      n === 'proponer_ascenso'
        ? Promise.resolve({ data: null, error: { message: 'ASCENSO_PENDIENTE' } })
        : base(n, ...r),
    )
    const u = userEvent.setup()
    render(<Niveles />)
    await u.click(await screen.findByRole('button', { name: 'Proponer' }))
    await u.selectOptions(
      await screen.findByLabelText('Examen aprobado por Lucía'),
      'rango:iniziato',
    )
    await u.click(screen.getByRole('button', { name: 'Enviar a aprobación' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Ya hay una propuesta pendiente')
  })

  it('el profesor no ve aprobar ni rechazar, solo cancelar la suya', async () => {
    simular([PENDIENTE])
    const u = userEvent.setup()
    render(<Niveles />)
    expect(screen.queryByRole('button', { name: 'Aprobar' })).not.toBeInTheDocument()
    await u.click(await screen.findByRole('button', { name: 'Cancelar propuesta' }))
    expect(rpc).toHaveBeenCalledWith('cancelar_ascenso', { p_id: 's1' })
  })
})

describe('Niveles del Dean y el Rector', () => {
  beforeEach(() => {
    rol = 'dean'
  })

  it('aprueba una propuesta (CA3)', async () => {
    simular([PENDIENTE])
    const u = userEvent.setup()
    render(<Niveles />)
    await u.click(await screen.findByRole('button', { name: 'Aprobar' }))
    expect(rpc).toHaveBeenCalledWith('aprobar_ascenso', { p_id: 's1' })
  })

  it('rechaza con motivo (CA4)', async () => {
    simular([PENDIENTE])
    const u = userEvent.setup()
    render(<Niveles />)
    await u.click(await screen.findByRole('button', { name: 'Rechazar' }))
    await u.type(screen.getByLabelText('Motivo (opcional)'), 'Aún no')
    await u.click(screen.getByRole('button', { name: 'Confirmar rechazo' }))
    expect(rpc).toHaveBeenCalledWith('rechazar_ascenso', { p_id: 's1', p_motivo: 'Aún no' })
  })

  it('ajusta el nivel y no deja guardar un conjunto inválido', async () => {
    simular([])
    const u = userEvent.setup()
    render(<Niveles />)
    await u.click(await screen.findByRole('button', { name: 'Ajustar' }))
    await u.click(screen.getByLabelText('F3L'))
    expect(screen.getByRole('button', { name: 'Guardar ajuste' })).toBeDisabled()
    await u.click(screen.getByLabelText('F1'))
    expect(screen.getByRole('button', { name: 'Guardar ajuste' })).toBeEnabled()
    await u.click(screen.getByRole('button', { name: 'Guardar ajuste' }))
    expect(rpc).toHaveBeenCalledWith('ajustar_nivel', {
      p_alumno: 'a1',
      p_formas: ['F3L'],
      p_rango: 'novizzio',
    })
  })
})
