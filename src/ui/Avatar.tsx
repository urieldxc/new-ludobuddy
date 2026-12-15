import { Avatar as AvatarHero, AvatarFallback } from '@heroui/react'
import type { Rol } from '../lib/auth/contexto'
import { ROL_COLOR, iniciales } from './roles'

/** Círculo con las iniciales (R7: la imagen de perfil llega en la T12). */
export function Avatar({ nombre, rol }: { nombre: string; rol: Rol }) {
  return (
    <AvatarHero className="size-10 shrink-0" aria-label={nombre}>
      <AvatarFallback
        className="font-display font-bold text-white"
        style={{ background: ROL_COLOR[rol] }}
      >
        {iniciales(nombre)}
      </AvatarFallback>
    </AvatarHero>
  )
}
