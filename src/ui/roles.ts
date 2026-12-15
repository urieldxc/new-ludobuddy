import type { Rol } from '../lib/auth/contexto'

export const ROL_ETIQUETA: Record<Rol, string> = {
  rector: 'Rector',
  dean: 'Dean',
  profesor: 'Profesor',
  alumno: 'Alumno',
}

/** Cada rol lleva el color de su hoja de sable. */
export const ROL_COLOR: Record<Rol, string> = {
  rector: 'var(--color-rector)',
  dean: 'var(--color-dean)',
  profesor: 'var(--color-profesor)',
  alumno: 'var(--color-alumno)',
}

export function iniciales(nombre: string): string {
  return nombre
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('')
}
