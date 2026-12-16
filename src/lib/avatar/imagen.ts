import { LADO_AVATAR, recorteCuadrado, rutaAvatar } from '../../domain/avatar'
import { supabase } from '../supabase/cliente'

const BUCKET = 'avatares'

/** Evento que avisa a todos los avatares visibles de que la imagen cambió. */
export const AVATAR_CAMBIADO = 'avatar-cambiado'

/** Recorta al centro, reduce a 256 px y recodifica como WebP/JPEG (quita los metadatos EXIF). */
export async function prepararImagen(archivo: File): Promise<Blob> {
  const bmp = await createImageBitmap(archivo)
  const { x, y, lado } = recorteCuadrado(bmp.width, bmp.height)
  const lienzo = document.createElement('canvas')
  lienzo.width = LADO_AVATAR
  lienzo.height = LADO_AVATAR
  const ctx = lienzo.getContext('2d')
  if (!ctx) throw new Error('No se pudo preparar la imagen.')
  ctx.drawImage(bmp, x, y, lado, lado, 0, 0, LADO_AVATAR, LADO_AVATAR)
  bmp.close()
  const blob = await new Promise<Blob | null>((ok) => lienzo.toBlob(ok, 'image/webp', 0.85))
  if (!blob) throw new Error('No se pudo preparar la imagen.')
  return blob
}

export async function subirAvatar(usuarioId: string, imagen: Blob) {
  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(rutaAvatar(usuarioId), imagen, { upsert: true, contentType: imagen.type })
  if (error) throw error
  window.dispatchEvent(new Event(AVATAR_CAMBIADO))
}

export async function quitarAvatar(usuarioId: string) {
  const { error } = await supabase.storage.from(BUCKET).remove([rutaAvatar(usuarioId)])
  if (error) throw error
  window.dispatchEvent(new Event(AVATAR_CAMBIADO))
}

/** URL temporal firmada, o null si el usuario no tiene imagen (o no puede verla). */
export async function urlAvatar(usuarioId: string): Promise<string | null> {
  const { data, error } = await supabase.storage
    .from(BUCKET)
    .createSignedUrl(rutaAvatar(usuarioId), 3600)
  return error || !data ? null : data.signedUrl
}
