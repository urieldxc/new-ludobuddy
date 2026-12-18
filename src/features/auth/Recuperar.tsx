import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '@heroui/react'
import { supabase } from '../../lib/supabase/cliente'
import { Campo } from '../../ui/Campo'
import { PantallaAcceso } from '../../ui/PantallaAcceso'

export function Recuperar() {
  const [correo, setCorreo] = useState('')
  const [enviado, setEnviado] = useState(false)
  const [enviando, setEnviando] = useState(false)

  async function enviar(e: FormEvent) {
    e.preventDefault()
    setEnviando(true)
    await supabase.auth.resetPasswordForEmail(correo.trim(), {
      redirectTo: `${window.location.origin}${import.meta.env.BASE_URL}nueva-contrasena`,
    })
    setEnviando(false)
    setEnviado(true) // Misma respuesta exista o no el correo.
  }

  return (
    <PantallaAcceso
      titulo="Recupera tu contraseña"
      subtitulo="Te enviamos un enlace al correo de tu cuenta."
    >
      {enviado ? (
        <p role="status" className="rounded-lg bg-superficie p-4">
          Si el correo tiene una cuenta, te llegará un enlace para elegir una contraseña nueva.
        </p>
      ) : (
        <form onSubmit={enviar} className="flex flex-col gap-4">
          <Campo
            id="correo"
            etiqueta="Correo"
            type="email"
            autoComplete="email"
            value={correo}
            onChange={(e) => setCorreo(e.target.value)}
            required
          />
          <Button type="submit" variant="primary" isPending={enviando} className="min-h-11">
            Enviar enlace
          </Button>
        </form>
      )}
      <Link to="/entrar" className="text-sm font-semibold underline underline-offset-4">
        Volver a entrar
      </Link>
    </PantallaAcceso>
  )
}
