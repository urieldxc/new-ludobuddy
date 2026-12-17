import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { InsigniaForma, NivelAlumno } from './InsigniaForma'

describe('InsigniaForma', () => {
  it('muestra el código y explica la forma al pasar el ratón', () => {
    render(<InsigniaForma forma="F4D" />)
    expect(screen.getByText('F4D').closest('[title]')).toHaveAttribute('title', 'Forma 4 de dagas')
  })

  it('distingue las básicas', () => {
    render(<InsigniaForma forma="Ypsilon" />)
    expect(screen.getByTitle('Ypsilon (forma básica)')).toBeInTheDocument()
  })
})

describe('NivelAlumno', () => {
  it('muestra el rango y todas las formas (CA1)', () => {
    render(<NivelAlumno rango="iniziato" formas={['F4L', 'F3D']} />)
    for (const t of ['Iniziato', 'F4L', 'F3D']) expect(screen.getByText(t)).toBeInTheDocument()
  })
})
