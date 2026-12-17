import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { afterEach, describe, expect, it } from 'vitest'
import { PaginaConPestanas } from './Pestanas'

afterEach(cleanup)

function Url() {
  const l = useLocation()
  return <p data-testid="url">{l.pathname + l.search}</p>
}

const PESTANAS = [
  { id: 'clases', texto: 'Clases', contenido: <p>Lista de clases</p> },
  { id: 'festivos', texto: 'Festivos', contenido: <p>Lista de festivos</p> },
]

function pagina(entrada = '/clases', pestanas = PESTANAS) {
  return render(
    <MemoryRouter initialEntries={[entrada]}>
      <PaginaConPestanas titulo="Clases" pestanas={pestanas} />
      <Url />
    </MemoryRouter>,
  )
}

describe('PaginaConPestanas (spec 010, R3 y R4)', () => {
  it('muestra el título y la primera pestaña por defecto', () => {
    pagina()
    expect(screen.getByRole('heading', { level: 1, name: 'Clases' })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'Clases', selected: true })).toBeInTheDocument()
    expect(screen.getByText('Lista de clases')).toBeInTheDocument()
    expect(screen.queryByText('Lista de festivos')).not.toBeInTheDocument()
  })

  it('abre la pestaña que indica la dirección, también al recargar (CA5)', () => {
    pagina('/clases?pestana=festivos')
    expect(screen.getByRole('tab', { name: 'Festivos', selected: true })).toBeInTheDocument()
    expect(screen.getByText('Lista de festivos')).toBeInTheDocument()
  })

  it('una pestaña desconocida cae en la primera', () => {
    pagina('/clases?pestana=inventada')
    expect(screen.getByText('Lista de clases')).toBeInTheDocument()
  })

  it('al elegir una pestaña cambia el contenido y la dirección', async () => {
    pagina()
    await userEvent.setup().click(screen.getByRole('tab', { name: 'Festivos' }))
    expect(screen.getByText('Lista de festivos')).toBeInTheDocument()
    expect(screen.getByTestId('url')).toHaveTextContent('/clases?pestana=festivos')
  })

  it('conserva el resto de parámetros de la dirección', async () => {
    pagina('/clases?academia=a1')
    await userEvent.setup().click(screen.getByRole('tab', { name: 'Festivos' }))
    expect(screen.getByTestId('url')).toHaveTextContent('academia=a1')
    expect(screen.getByTestId('url')).toHaveTextContent('pestana=festivos')
  })

  it('con una sola pestaña no pinta la barra y muestra su contenido', () => {
    pagina('/asistencia', [PESTANAS[0]])
    expect(screen.queryByRole('tablist')).not.toBeInTheDocument()
    expect(screen.getByText('Lista de clases')).toBeInTheDocument()
  })

  it('la barra se desplaza en horizontal sin ensanchar la página (CA13)', () => {
    pagina()
    expect(screen.getByRole('tablist').className).toMatch(/overflow-x-auto/)
  })

  it('enlaza cada pestaña con su panel para los lectores de pantalla', () => {
    pagina()
    const pestana = screen.getByRole('tab', { name: 'Clases' })
    expect(screen.getByRole('tabpanel')).toHaveAttribute(
      'id',
      pestana.getAttribute('aria-controls'),
    )
  })
})
