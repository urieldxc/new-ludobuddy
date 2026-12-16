import { useEffect, useState } from 'react'
import { Avatar as AvatarHero, AvatarFallback, AvatarImage } from '@heroui/react'
import type { Rol } from '../lib/auth/contexto'
import { AVATAR_CAMBIADO, urlAvatar } from '../lib/avatar/imagen'
import { ROL_COLOR, iniciales } from './roles'

/** Círculo con la imagen de perfil (R7) o, si no hay, las iniciales sobre el color del rol. */
export function Avatar({
  nombre,
  rol,
  usuarioId,
  className = 'size-10',
}: {
  nombre: string
  rol: Rol
  usuarioId?: string
  className?: string
}) {
  const [url, setUrl] = useState<string | null>(null)
  const [version, setVersion] = useState(0)

  useEffect(() => {
    const alCambiar = () => setVersion((v) => v + 1)
    window.addEventListener(AVATAR_CAMBIADO, alCambiar)
    return () => window.removeEventListener(AVATAR_CAMBIADO, alCambiar)
  }, [])

  useEffect(() => {
    let vigente = true
    if (!usuarioId) return
    void urlAvatar(usuarioId).then((u) => {
      if (vigente) setUrl(u)
    })
    return () => {
      vigente = false
    }
  }, [usuarioId, version])

  return (
    <AvatarHero className={`${className} shrink-0 !rounded-full`} aria-label={nombre}>
      {url ? <AvatarImage src={url} alt="" /> : null}
      <AvatarFallback
        className="font-display font-bold text-superficie"
        style={{ background: ROL_COLOR[rol] }}
      >
        {iniciales(nombre)}
      </AvatarFallback>
    </AvatarHero>
  )
}
