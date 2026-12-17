import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { AsistenciaPorForma } from './AsistenciaPorForma'

describe('AsistenciaPorForma', () => {
  it('muestra el porcentaje y los apuntados de cada forma (CA11)', () => {
    render(
      <AsistenciaPorForma
        datos={[{ forma: 'F4L', apuntados: 10, contables: 10, asistidas: 6, porcentaje: 60 }]}
      />,
    )
    expect(screen.getByText('F4L')).toBeInTheDocument()
    expect(screen.getByText('60 % de asistencia')).toBeInTheDocument()
    expect(screen.getByText('10 apuntados')).toBeInTheDocument()
  })

  it('dice "Sin datos" cuando no hay sesiones contables (CA12)', () => {
    render(
      <AsistenciaPorForma
        datos={[{ forma: 'F3D', apuntados: 1, contables: 0, asistidas: 0, porcentaje: null }]}
      />,
    )
    expect(screen.getByText('Sin datos')).toBeInTheDocument()
    expect(screen.getByText('1 apuntado')).toBeInTheDocument()
  })

  it('avisa si ninguna clase tiene forma', () => {
    render(<AsistenciaPorForma datos={[]} />)
    expect(screen.getByText(/ninguna clase con forma/i)).toBeInTheDocument()
  })
})
