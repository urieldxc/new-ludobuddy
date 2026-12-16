/** Reglas de la imagen de perfil (spec 001 R7). */
export const LADO_AVATAR = 256
export const MAX_BYTES_AVATAR = 2 * 1024 * 1024
export const TIPOS_AVATAR = ['image/jpeg', 'image/png', 'image/webp'] as const

export type ResultadoImagen = { valida: true } | { valida: false; motivo: 'formato' | 'tamano' }

export function validarImagen(archivo: { tipo: string; bytes: number }): ResultadoImagen {
  if (!(TIPOS_AVATAR as readonly string[]).includes(archivo.tipo)) {
    return { valida: false, motivo: 'formato' }
  }
  if (archivo.bytes <= 0 || archivo.bytes > MAX_BYTES_AVATAR) {
    return { valida: false, motivo: 'tamano' }
  }
  return { valida: true }
}

/** Cuadrado centrado que se conserva de una imagen de ancho × alto. */
export function recorteCuadrado(ancho: number, alto: number) {
  const lado = Math.min(ancho, alto)
  return { x: Math.floor((ancho - lado) / 2), y: Math.floor((alto - lado) / 2), lado }
}

/** Ruta en el bucket `avatares`: una sola imagen por usuario, en su carpeta. */
export function rutaAvatar(usuarioId: string) {
  return `${usuarioId}/avatar`
}
