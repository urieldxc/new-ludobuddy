import { useRef, useState } from 'react'
import { Button } from '@heroui/react'
import { validarImagen } from '../../domain/avatar'
import { useAuth } from '../../lib/auth/contexto'
import { prepararImagen, quitarAvatar, subirAvatar } from '../../lib/avatar/imagen'
import { Avatar } from '../../ui/Avatar'
import { ROL_ETIQUETA } from '../../ui/roles'
import { CambioDatos } from './CambioDatos'
import { MiNivel } from './MiNivel'

const MOTIVOS = {
  formato: 'Usa una imagen JPEG, PNG o WebP.',
  tamano: 'La imagen pesa más de 2 MB. Elige una más pequeña.',
} as const

export function MiPerfil() {
  const { perfil } = useAuth()
  const entrada = useRef<HTMLInputElement>(null)
  const [ocupado, setOcupado] = useState(false)
  const [mensaje, setMensaje] = useState<{ tipo: 'ok' | 'error'; texto: string } | null>(null)
  if (!perfil) return null

  async function elegir(archivo: File | undefined) {
    if (!archivo || !perfil) return
    const r = validarImagen({ tipo: archivo.type, bytes: archivo.size })
    if (!r.valida) {
      setMensaje({ tipo: 'error', texto: MOTIVOS[r.motivo] })
      return
    }
    setOcupado(true)
    setMensaje(null)
    try {
      await subirAvatar(perfil.id, await prepararImagen(archivo))
      setMensaje({ tipo: 'ok', texto: 'Imagen de perfil actualizada.' })
    } catch {
      setMensaje({ tipo: 'error', texto: 'No se pudo subir la imagen. Inténtalo de nuevo.' })
    } finally {
      setOcupado(false)
      if (entrada.current) entrada.current.value = ''
    }
  }

  async function quitar() {
    if (!perfil) return
    setOcupado(true)
    setMensaje(null)
    try {
      await quitarAvatar(perfil.id)
      setMensaje({ tipo: 'ok', texto: 'Imagen quitada. Se muestran tus iniciales.' })
    } catch {
      setMensaje({ tipo: 'error', texto: 'No se pudo quitar la imagen. Inténtalo de nuevo.' })
    } finally {
      setOcupado(false)
    }
  }

  return (
    <section className="flex max-w-xl flex-col gap-6">
      <h1 className="text-3xl font-bold">Mi perfil</h1>
      <div className="flex items-center gap-5">
        <Avatar nombre={perfil.nombre} rol={perfil.rol} usuarioId={perfil.id} className="size-24" />
        <div className="flex flex-col gap-1">
          <p className="text-xl font-bold">{perfil.nombre}</p>
          <p className="text-sm text-tinta-suave">{ROL_ETIQUETA[perfil.rol]}</p>
        </div>
      </div>
      <div className="flex flex-col gap-3">
        <p className="text-sm text-tinta-suave">
          Tu imagen la ven las personas de tu academia y el Rector. JPEG, PNG o WebP, hasta 2 MB; se
          recorta en cuadrado.
        </p>
        <input
          ref={entrada}
          id="imagen-perfil"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="sr-only"
          onChange={(e) => void elegir(e.target.files?.[0])}
        />
        <div className="flex flex-wrap gap-2">
          <Button isDisabled={ocupado} onPress={() => entrada.current?.click()}>
            Cambiar imagen
          </Button>
          <Button variant="outline" isDisabled={ocupado} onPress={() => void quitar()}>
            Quitar imagen
          </Button>
        </div>
        <p
          role="status"
          className={`min-h-6 text-sm ${mensaje?.tipo === 'error' ? 'text-error' : 'text-tinta-suave'}`}
        >
          {mensaje?.texto}
        </p>
      </div>
      {perfil.rol === 'alumno' ? <MiNivel /> : null}
      <CambioDatos />
    </section>
  )
}
