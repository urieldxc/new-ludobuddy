import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const rpc = vi.fn()
const tablas: Record<string, { data: unknown }> = {}

vi.mock('../../lib/supabase/cliente', () => {
  const consulta = (t: string) => {
    const c = {
      select: () => c,
      eq: () => c,
      maybeSingle: () => Promise.resolve(tablas[t] ?? { data: null }),
    }
    return c
  }
  return { supabase: { from: (t: string) => consulta(t), rpc: (...a: unknown[]) => rpc(...a) } }
})
vi.mock('../seguimiento/seguimiento', () => ({
  cargarSeguimiento: () =>
    Promise.resolve({
      filas: [],
      asistencias: [],
      seguimiento: [],
      concesiones: [],
      matriculas: [],
      movimientos: [],
    }),
}))
vi.mock('../dashboard/DetalleAlumno', () => ({
  DetalleAlumno: ({ alumno }: { alumno: { nombre: string } }) => (
    <p>Detalle de asistencia de {alumno.nombre}</p>
  ),
}))

import { FichaAlumno } from './FichaAlumno'

const CLASES = [
  { id: 'c1', nombre: 'Lunes F4L', dia: 1, hora: '18:00:00' },
  { id: 'c2', nombre: 'Miércoles F1', dia: 3, hora: '19:00:00' },
]

function ficha(parche: Partial<Parameters<typeof FichaAlumno>[0]> = {}) {
  const props = {
    alumno: { id: 'a1', nombre: 'Lucía Martín' },
    nivel: {
      nombre: 'Lucía Martín',
      rango: 'iniziato' as const,
      formas: ['F4L' as const, 'F3D' as const],
    },
    clases: CLASES,
    matriculas: [{ clase_id: 'c1' }],
    periodoId: 'p1',
    ajustes: { ludosport_plus: true, federado: false },
    esRector: false,
    academias: [{ id: 'x', nombre: 'La orden del fuego' }],
    academiaActualId: 'y',
    onCambio: vi.fn(),
    onNivelCambiado: vi.fn(),
    ...parche,
  }
  render(<FichaAlumno {...props} />)
  return props
}

beforeEach(() => {
  rpc.mockReset()
  rpc.mockResolvedValue({ data: null, error: null })
  tablas.perfiles = {
    data: {
      correo: 'lucia@ej.es',
      telefono: '600111222',
      nacimiento: '2000-03-05',
      estado: 'activo',
    },
  }
  tablas.tutores = { data: null }
  tablas.periodos = {
    data: { id: 'p1', nombre: '2026-2027', inicio: '2026-09-01', fin: '2027-07-31' },
  }
})
afterEach(cleanup)

describe('FichaAlumno (spec 010, R6 y R7)', () => {
  it('muestra los datos personales (CA6)', async () => {
    ficha()
    expect(await screen.findByText('lucia@ej.es')).toBeInTheDocument()
    expect(screen.getByText('600111222')).toBeInTheDocument()
    expect(screen.getByText('2000-03-05')).toBeInTheDocument()
  })

  it('muestra el tutor de un menor', async () => {
    tablas.tutores = { data: { nombre: 'Ana Martín', contacto: '611000000', consentimiento: true } }
    ficha()
    expect(await screen.findByText(/Ana Martín/)).toBeInTheDocument()
    expect(screen.getByText(/611000000/)).toBeInTheDocument()
  })

  it('muestra el nivel con sus insignias y el rango (CA6)', async () => {
    ficha()
    for (const t of ['Iniziato', 'F4L', 'F3D'])
      expect(await screen.findByText(t)).toBeInTheDocument()
  })

  it('promociona fijando forma y rango desde la ficha (CA7)', async () => {
    const p = ficha({ nivel: { nombre: 'Lucía', rango: 'novizzio', formas: ['F1'] } })
    const u = userEvent.setup()
    await u.click(await screen.findByRole('button', { name: 'Ajustar nivel' }))
    await u.click(screen.getByLabelText('F1'))
    await u.click(screen.getByLabelText('F2'))
    await u.click(screen.getByRole('button', { name: 'Guardar ajuste' }))
    expect(rpc).toHaveBeenCalledWith('ajustar_nivel', {
      p_alumno: 'a1',
      p_formas: ['F2'],
      p_rango: 'novizzio',
    })
    await waitFor(() => expect(p.onNivelCambiado).toHaveBeenCalled())
  })

  it('sin nivel (cuenta no activa) no ofrece ajustarlo', async () => {
    ficha({ nivel: undefined })
    await screen.findByText('lucia@ej.es')
    expect(screen.queryByRole('button', { name: 'Ajustar nivel' })).not.toBeInTheDocument()
  })

  it('lista las clases matriculadas y permite quitar y matricular', async () => {
    const p = ficha()
    const u = userEvent.setup()
    expect(await screen.findByText(/Lunes F4L · Lunes 18:00/)).toBeInTheDocument()
    await u.click(screen.getByRole('button', { name: 'Quitar de Lunes F4L' }))
    expect(rpc).toHaveBeenCalledWith('desmatricular', { p_alumno: 'a1', p_clase: 'c1' })
    await u.selectOptions(screen.getByLabelText('Matricular a Lucía Martín'), 'c2')
    expect(rpc).toHaveBeenCalledWith('matricular', { p_alumno: 'a1', p_clase: 'c2' })
    await waitFor(() => expect(p.onCambio).toHaveBeenCalled())
  })

  it('marca Ludosport+ y federado del periodo', async () => {
    ficha()
    const u = userEvent.setup()
    expect(await screen.findByLabelText('Ludosport+ pagado')).toBeChecked()
    await u.click(screen.getByLabelText('Federado'))
    expect(rpc).toHaveBeenCalledWith('establecer_alumno_periodo', {
      p_alumno: 'a1',
      p_periodo: 'p1',
      p_ludosport_plus: true,
      p_federado: true,
    })
  })

  it('solo el Rector puede cambiar al alumno de academia', async () => {
    ficha()
    await screen.findByText('lucia@ej.es')
    expect(screen.queryByLabelText('Cambiar de academia a Lucía Martín')).not.toBeInTheDocument()
    cleanup()
    ficha({ esRector: true })
    const u = userEvent.setup()
    await u.selectOptions(await screen.findByLabelText('Cambiar de academia a Lucía Martín'), 'x')
    expect(rpc).toHaveBeenCalledWith('cambiar_academia_alumno', { p_alumno: 'a1', p_academia: 'x' })
  })

  it('muestra la asistencia y las recuperaciones del periodo', async () => {
    ficha()
    expect(await screen.findByText('Detalle de asistencia de Lucía Martín')).toBeInTheDocument()
  })

  it('avisa si no hay un periodo en curso', async () => {
    ficha({ periodoId: '' })
    expect(await screen.findByText(/No hay un periodo en curso/)).toBeInTheDocument()
  })

  it('da de baja al alumno', async () => {
    const p = ficha()
    const u = userEvent.setup()
    await u.click(await screen.findByRole('button', { name: 'Dar de baja' }))
    expect(rpc).toHaveBeenCalledWith('baja_alumno', { p_alumno: 'a1' })
    await waitFor(() => expect(p.onCambio).toHaveBeenCalled())
  })

  it('explica si una acción falla', async () => {
    rpc.mockResolvedValue({ data: null, error: { message: 'x' } })
    ficha()
    const u = userEvent.setup()
    await u.click(await screen.findByRole('button', { name: 'Dar de baja' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('No se pudo completar la acción')
  })
})
