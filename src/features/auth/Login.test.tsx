import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const signInWithPassword = vi.fn()
vi.mock('../../lib/supabase/cliente', () => ({
  supabase: { auth: { signInWithPassword: (...a: unknown[]) => signInWithPassword(...a) } },
}))

import { Login } from './Login'

async function entrar(correo: string, contrasena: string) {
  const u = userEvent.setup()
  render(
    <MemoryRouter>
      <Login />
    </MemoryRouter>,
  )
  await u.type(screen.getByLabelText('Correo'), correo)
  await u.type(screen.getByLabelText('Contraseña'), contrasena)
  await u.click(screen.getByRole('button', { name: 'Entrar' }))
}

describe('Login (CA5)', () => {
  beforeEach(() => signInWithPassword.mockReset())
  afterEach(cleanup)

  it('envía las credenciales tal cual a Supabase', async () => {
    signInWithPassword.mockResolvedValue({ error: null })
    await entrar(' ana@ejemplo.es ', 'secreta123')
    await waitFor(() =>
      expect(signInWithPassword).toHaveBeenCalledWith({
        email: 'ana@ejemplo.es',
        password: 'secreta123',
      }),
    )
  })

  it('muestra el mismo error genérico con correo inexistente y con contraseña errónea', async () => {
    signInWithPassword.mockResolvedValue({ error: { message: 'Invalid login credentials' } })
    await entrar('nadie@ejemplo.es', 'mal-mal-mal')
    const primero = (await screen.findByRole('alert')).textContent
    expect(primero).toBe('El correo o la contraseña no son correctos.')

    signInWithPassword.mockResolvedValue({ error: { message: 'Email not confirmed' } })
    cleanup()
    await entrar('ana@ejemplo.es', 'otra-clave')
    const segundo = (await screen.findByRole('alert')).textContent
    expect(segundo).toBe(primero)
    expect(`${primero}${segundo}`).not.toMatch(/inexistente|no existe|confirm|Invalid/i)
  })
})
