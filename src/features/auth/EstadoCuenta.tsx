import { useState } from 'react'
import { Button } from '@heroui/react'
import { supabase } from '../../lib/supabase/cliente'
import { useAuth } from '../../lib/auth/contexto'
import { PantallaAcceso } from '../../ui/PantallaAcceso'
import { ROL_COLOR } from '../../ui/roles'

/** Pantalla para cuentas que aún no pueden entrar: pendiente, rechazada o desactivada. */
export function EstadoCuenta() {
  const { perfil, recargarPerfil, cerrarSesion } = useAuth()
  const [trabajando, setTrabajando] = useState(false)
  if (!perfil) return null

  async function volverASolicitar() {
    setTrabajando(true)
    await supabase.rpc('volver_a_solicitar')
    await recargarPerfil()
    setTrabajando(false)
  }

  const quien = perfil.rol === 'dean' ? 'el Rector' : 'el Dean de tu academia'
  return (
    <PantallaAcceso
      hoja={ROL_COLOR[perfil.rol]}
      titulo={
        perfil.estado === 'pendiente'
          ? 'Tu solicitud está en revisión'
          : perfil.estado === 'rechazado'
            ? 'Tu solicitud no se aprobó'
            : 'Tu cuenta está desactivada'
      }
    >
      {perfil.estado === 'pendiente' ? (
        <>
          <p>
            Hola, {perfil.nombre}. Cuando {quien} apruebe tu cuenta podrás entrar.
          </p>
          <Button variant="outline" isPending={trabajando} onPress={() => void recargarPerfil()}>
            Comprobar de nuevo
          </Button>
        </>
      ) : null}
      {perfil.estado === 'rechazado' ? (
        <>
          <p>
            {perfil.motivo_rechazo ? `Motivo: ${perfil.motivo_rechazo}` : 'No se indicó un motivo.'}
          </p>
          <Button variant="primary" isPending={trabajando} onPress={() => void volverASolicitar()}>
            Volver a solicitar
          </Button>
        </>
      ) : null}
      {perfil.estado === 'desactivado' ? (
        <p>Habla con {quien} si crees que es un error. Tu historial se conserva.</p>
      ) : null}
      <Button variant="ghost" onPress={() => void cerrarSesion()}>
        Salir
      </Button>
    </PantallaAcceso>
  )
}
