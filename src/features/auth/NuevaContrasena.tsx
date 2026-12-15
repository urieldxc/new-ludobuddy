import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from '@heroui/react'
import { supabase } from '../../lib/supabase/cliente'
import { CONTRASENA_MINIMA } from '../../domain/registro'
import { Campo } from '../../ui/Campo'
import { PantallaAcceso } from '../../ui/PantallaAcceso'

export function NuevaContrasena() {
  const navegar = useNavigate()
  const [contrasena, setContrasena] = useState('')
  const [error, setError] = useState('')

  async function enviar(e: FormEvent) {
    e.preventDefault()
    if (contrasena.length < CONTRASENA_MINIMA) {
      setError(`La contraseña necesita al menos ${CONTRASENA_MINIMA} caracteres.`)
      return
    }
    const { error: fallo } = await supabase.auth.updateUser({ password: contrasena })
    if (fallo) setError('El enlace ha caducado. Pide uno nuevo desde "He olvidado mi contraseña".')
    else navegar('/', { replace: true })
  }

  return (
    <PantallaAcceso titulo="Elige una contraseña nueva">
      <form onSubmit={enviar} className="flex flex-col gap-4">
        <Campo
          id="contrasena"
          etiqueta="Contraseña nueva"
          type="password"
          autoComplete="new-password"
          value={contrasena}
          onChange={(e) => setContrasena(e.target.value)}
          error={error}
          ayuda={`Mínimo ${CONTRASENA_MINIMA} caracteres.`}
        />
        <Button type="submit" variant="primary" className="min-h-11">
          Guardar contraseña
        </Button>
      </form>
    </PantallaAcceso>
  )
}
