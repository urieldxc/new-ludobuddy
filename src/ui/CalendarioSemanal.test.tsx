import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { CalendarioSemanal, type EventoCalendario } from './CalendarioSemanal'

afterEach(cleanup)

const eventos: EventoCalendario[] = [
  { id: 'a', fecha: '2026-12-14', hora: '18:00', titulo: 'Sable lunes', estado: 'normal' },
  { id: 'b', fecha: '2026-12-16', hora: '19:00', titulo: 'Daga miércoles', estado: 'normal' },
  { id: 'c', fecha: '2026-12-16', hora: '19:00', titulo: 'Bastón miércoles', estado: 'normal' },
  { id: 'd', fecha: '2026-12-17', hora: '18:00', titulo: 'Cancelada jueves', estado: 'cancelada' },
]

function pintar(props: Partial<Parameters<typeof CalendarioSemanal>[0]> = {}) {
  const onSemana = vi.fn()
  const onElegir = vi.fn()
  render(
    <CalendarioSemanal
      lunes="2026-12-14"
      onSemana={onSemana}
      eventos={eventos}
      hoy="2026-12-16"
      onElegir={onElegir}
      {...props}
    />,
  )
  return { onSemana, onElegir }
}

describe('CalendarioSemanal (R1–R5)', () => {
  it('pinta cada clase en su día y a su hora (CA1)', () => {
    pintar()
    const lunes = screen.getByRole('button', { name: /Sable lunes/ })
    expect(lunes).toHaveTextContent('18:00')
    expect(screen.getByRole('button', { name: /Daga miércoles/ })).toBeInTheDocument()
  })

  it('destaca hoy', () => {
    pintar()
    expect(screen.getByText('(hoy)')).toBeInTheDocument()
  })

  it('navega de semana y vuelve a hoy (CA2)', async () => {
    const { onSemana } = pintar({ lunes: '2026-12-21' })
    const u = userEvent.setup()
    await u.click(screen.getByRole('button', { name: 'Semana siguiente' }))
    expect(onSemana).toHaveBeenLastCalledWith('2026-12-28')
    await u.click(screen.getByRole('button', { name: 'Semana anterior' }))
    expect(onSemana).toHaveBeenLastCalledWith('2026-12-14')
    await u.click(screen.getByRole('button', { name: 'Hoy' }))
    expect(onSemana).toHaveBeenLastCalledWith('2026-12-14')
  })

  it('muestra las dos clases que coinciden a la vez (R4)', () => {
    pintar()
    expect(screen.getByRole('button', { name: /Daga miércoles/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Bastón miércoles/ })).toBeInTheDocument()
  })

  it('marca las canceladas y los festivos (R5)', () => {
    pintar({ festivos: [{ fecha: '2026-12-15', nombre: 'Día del centro' }] })
    expect(
      screen.getByRole('button', { name: /Cancelada jueves \(cancelada\)/ }),
    ).toBeInTheDocument()
    expect(screen.getAllByText('Día del centro').length).toBeGreaterThan(0)
  })

  it('al pulsar un bloque avisa con su id', async () => {
    const { onElegir } = pintar()
    await userEvent.setup().click(screen.getByRole('button', { name: /Sable lunes/ }))
    expect(onElegir).toHaveBeenCalledWith('a')
  })

  it('en móvil se elige el día a ver (CA8)', async () => {
    pintar()
    const grupo = screen.getByRole('group', { name: 'Día de la semana' })
    const u = userEvent.setup()
    expect(within(grupo).getByRole('button', { pressed: true })).toHaveTextContent('X')
    await u.click(within(grupo).getAllByRole('button')[0])
    expect(within(grupo).getByRole('button', { pressed: true })).toHaveTextContent('L')
  })
})
