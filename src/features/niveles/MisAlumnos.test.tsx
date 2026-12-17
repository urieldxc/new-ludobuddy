import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const rpc = vi.fn()
vi.mock('../../lib/supabase/cliente', () => ({
  supabase: { rpc: (...a: unknown[]) => rpc(...a) },
}))

import { MisAlumnos } from './MisAlumnos'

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

beforeEach(() => rpc.mockReset())
afterEach(cleanup)

describe('MisAlumnos (profesor)', () => {
  it('propone el examen de F2 de un alumno en F1 (CA2, CA9)', async () => {
    simular([])
    const u = userEvent.setup()
    render(<MisAlumnos />)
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
    render(<MisAlumnos />)
    await u.click(await screen.findByRole('button', { name: 'Proponer' }))
    await u.selectOptions(
      await screen.findByLabelText('Examen aprobado por Lucía'),
      'rango:iniziato',
    )
    await u.click(screen.getByRole('button', { name: 'Enviar a aprobación' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Ya hay una propuesta pendiente')
  })

  it('no ofrece aprobar ni rechazar, solo cancelar la propuesta propia', async () => {
    simular([PENDIENTE])
    const u = userEvent.setup()
    render(<MisAlumnos />)
    expect(screen.queryByRole('button', { name: 'Aprobar' })).not.toBeInTheDocument()
    await u.click(await screen.findByRole('button', { name: 'Cancelar propuesta' }))
    expect(rpc).toHaveBeenCalledWith('cancelar_ascenso', { p_id: 's1' })
  })

  it('el profesor ve el motivo de un rechazo (spec 009, R9)', async () => {
    simular([{ ...PENDIENTE, estado: 'rechazada', motivo: 'Aún no está listo' }])
    render(<MisAlumnos />)
    expect(await screen.findByText('Motivo: Aún no está listo')).toBeInTheDocument()
  })

  it('avisa cuando no hay alumnos', async () => {
    simular([], [])
    render(<MisAlumnos />)
    expect(await screen.findByText(/No hay alumnos matriculados/)).toBeInTheDocument()
  })
})
