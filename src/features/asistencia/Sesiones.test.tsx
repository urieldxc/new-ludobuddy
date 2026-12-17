import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { SesionesAsistencia } from './Sesiones'

const datos = vi.hoisted(() => ({ sesiones: [] as Record<string, unknown>[] }))
vi.mock('../../lib/supabase/rpc', () => ({
  hoyMadrid: () => '2026-12-16',
  DIAS: ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'],
}))
vi.mock('../../lib/supabase/cliente', () => {
  const crear = (tabla: string) => {
    let desde = ''
    let hasta = ''
    const c: Record<string, unknown> = {}
    c.select = () => c
    c.gte = (_: string, v: string) => ((desde = v), c)
    c.lte = (_: string, v: string) => ((hasta = v), c)
    c.order = () => c
    c.limit = () => c
    c.in = () => c
    c.then = (res: (v: unknown) => unknown) =>
      Promise.resolve({
        data:
          tabla === 'sesiones'
            ? datos.sesiones.filter(
                (s) => (s.fecha as string) >= desde && (s.fecha as string) <= hasta,
              )
            : [
                { id: 'c1', nombre: 'Sable lunes', forma: 'F4L' },
                { id: 'c2', nombre: 'Daga tarde', forma: null },
              ],
      }).then(res)
    return c
  }
  return { supabase: { from: crear } }
})

const sesion = (id: string, clase: string, hora: string, fecha = '2026-12-16') => ({
  id,
  fecha,
  hora: `${hora}:00`,
  estado: 'activa',
  clase_id: clase,
})

function pintar() {
  render(
    <MemoryRouter>
      <SesionesAsistencia />
    </MemoryRouter>,
  )
}
afterEach(cleanup)
beforeEach(() => {
  datos.sesiones = []
})

describe('Pasar lista: sesiones de hoy y calendario (spec 011)', () => {
  it('con tres sesiones hoy las ofrece y no muestra la tabla (CA4)', async () => {
    datos.sesiones = [
      sesion('s1', 'c1', '17:00'),
      sesion('s2', 'c2', '18:00'),
      sesion('s3', 'c1', '19:00'),
    ]
    pintar()
    expect(await screen.findByText('Hay 3 sesiones hoy: elige cuál.')).toBeInTheDocument()
    expect(screen.getAllByRole('link', { name: /Sable lunes|Daga tarde/ })).toHaveLength(3)
    expect(
      screen.queryByText('Sesiones de la última semana y de la próxima.'),
    ).not.toBeInTheDocument()
  })

  it('con una sola sesión la abre con un gesto (CA5)', async () => {
    datos.sesiones = [sesion('s1', 'c1', '18:00')]
    pintar()
    const enlace = await screen.findByRole('link', { name: /Pasar lista/ })
    expect(enlace).toHaveAttribute('href', '/asistencia/s1')
  })

  it('sin sesiones hoy avisa y sigue ofreciendo el calendario (CA6)', async () => {
    pintar()
    expect(await screen.findByText(/Hoy no hay sesiones/)).toBeInTheDocument()
    expect(screen.getByRole('grid', { name: 'Calendario semanal' })).toBeInTheDocument()
  })

  it('"Ver como lista" muestra la tabla y "Ver calendario" la oculta (CA7)', async () => {
    datos.sesiones = [sesion('s1', 'c1', '18:00'), sesion('s9', 'c2', '19:00', '2026-12-18')]
    pintar()
    const u = userEvent.setup()
    await u.click(screen.getByRole('button', { name: 'Ver como lista' }))
    expect(
      await screen.findByText('Sesiones de la última semana y de la próxima.'),
    ).toBeInTheDocument()
    expect(screen.queryByRole('grid', { name: 'Calendario semanal' })).not.toBeInTheDocument()
    await u.click(screen.getByRole('button', { name: 'Ver calendario' }))
    await waitFor(() =>
      expect(screen.getByRole('grid', { name: 'Calendario semanal' })).toBeInTheDocument(),
    )
    expect(
      screen.queryByText('Sesiones de la última semana y de la próxima.'),
    ).not.toBeInTheDocument()
  })

  it('el calendario marca las sesiones de otros días de la semana (R11)', async () => {
    datos.sesiones = [sesion('s9', 'c2', '19:00', '2026-12-18')]
    pintar()
    expect(await screen.findByRole('button', { name: /19:00 Daga tarde/ })).toBeInTheDocument()
  })
})
