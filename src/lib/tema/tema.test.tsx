import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { BotonTema } from '../../ui/BotonTema'
import { resolverTema } from './tema'

describe('tema', () => {
  it('manda la elección guardada y, sin ella, el sistema', () => {
    expect(resolverTema('claro', true)).toBe('claro')
    expect(resolverTema('oscuro', false)).toBe('oscuro')
    expect(resolverTema(null, true)).toBe('oscuro')
    expect(resolverTema('otra cosa', false)).toBe('claro')
  })

  it('el botón alterna la clase dark del documento', async () => {
    const u = userEvent.setup()
    render(<BotonTema />)
    await u.click(screen.getByRole('button', { name: 'Modo oscuro' }))
    expect(document.documentElement).toHaveClass('dark')
    await u.click(screen.getByRole('button', { name: 'Modo claro' }))
    expect(document.documentElement).not.toHaveClass('dark')
  })
})
