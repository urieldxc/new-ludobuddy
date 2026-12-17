import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import type { FiltroPersonas } from '../../domain/personas'
import { BarraFiltros } from './BarraFiltros'

afterEach(cleanup)

function Prueba({ academias }: { academias?: { id: string; nombre: string }[] }) {
  const [f, setF] = useState<FiltroPersonas>({})
  return (
    <>
      <BarraFiltros filtro={f} onCambio={setF} academias={academias} />
      <p data-testid="filtro">{JSON.stringify(f)}</p>
    </>
  )
}
const filtro = () => JSON.parse(screen.getByTestId('filtro').textContent ?? '{}')

describe('BarraFiltros (spec 010, R11)', () => {
  it('escribe el texto de búsqueda', async () => {
    render(<Prueba />)
    await userEvent
      .setup()
      .type(screen.getByRole('searchbox', { name: 'Buscar por nombre' }), 'gil')
    expect(filtro().texto).toBe('gil')
  })

  it('filtra por estado', async () => {
    render(<Prueba />)
    await userEvent.setup().selectOptions(screen.getByLabelText('Estado'), 'activo')
    expect(filtro().estado).toBe('activo')
  })

  it('combina texto y estado (CA12)', async () => {
    render(<Prueba />)
    const u = userEvent.setup()
    await u.type(screen.getByRole('searchbox', { name: 'Buscar por nombre' }), 'gil')
    await u.selectOptions(screen.getByLabelText('Estado'), 'activo')
    expect(filtro()).toMatchObject({ texto: 'gil', estado: 'activo' })
  })

  it('sin academias no muestra el filtro de academia', () => {
    render(<Prueba />)
    expect(screen.queryByLabelText('Academia')).not.toBeInTheDocument()
  })

  it('con academias (Rector) permite filtrar por academia', async () => {
    render(<Prueba academias={[{ id: 'a1', nombre: 'La orden del fuego' }]} />)
    await userEvent.setup().selectOptions(screen.getByLabelText('Academia'), 'a1')
    expect(filtro().academiaId).toBe('a1')
  })
})
