import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Button } from '@heroui/react'
import { supabase } from '../../lib/supabase/cliente'
import { Campo } from '../../ui/Campo'
import { PantallaAcceso } from '../../ui/PantallaAcceso'

export function Login() {
  const navegar = useNavigate()
  const [correo, setCorreo] = useState('')
  const [contrasena, setContrasena] = useState('')
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)

  async function enviar(e: FormEvent) {
    e.preventDefault()
    setEnviando(true)
    setError('')
    const { error: fallo } = await supabase.auth.signInWithPassword({
      email: correo.trim(),
      password: contrasena,
    })
    setEnviando(false)
    // Error genérico: no revela si falló el correo o la contraseña (CA5).
    if (fallo) setError('El correo o la contraseña no son correctos.')
    else navegar('/', { replace: true })
  }

  return (
    <PantallaAcceso
      titulo="Entra a tu academia"
      subtitulo="Pasa lista, avisa de tu ausencia y sigue tu asistencia."
    >
      <form onSubmit={enviar} className="flex flex-col gap-4" noValidate>
        <Campo
          id="correo"
          etiqueta="Correo"
          type="email"
          autoComplete="email"
          value={correo}
          onChange={(e) => setCorreo(e.target.value)}
          required
        />
        <Campo
          id="contrasena"
          etiqueta="Contraseña"
          type="password"
          autoComplete="current-password"
          value={contrasena}
          onChange={(e) => setContrasena(e.target.value)}
          required
        />
        {error ? (
          <p role="alert" className="text-sm font-semibold text-error">
            {error}
          </p>
        ) : null}
        <Button type="submit" variant="primary" isPending={enviando} className="min-h-11">
          Entrar
        </Button>
      </form>
      <nav className="flex flex-col gap-2 text-sm">
        <Link to="/recuperar" className="font-semibold underline underline-offset-4">
          He olvidado mi contraseña
        </Link>
        <Link to="/registro" className="font-semibold underline underline-offset-4">
          Crear una cuenta
        </Link>
      </nav>
    </PantallaAcceso>
  )
}
