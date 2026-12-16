import { describe, expect, it } from 'vitest'
import { LADO_AVATAR, rutaAvatar, recorteCuadrado, validarImagen } from './avatar'

describe('validarImagen (spec 001 R7)', () => {
  it('acepta JPEG, PNG y WebP de hasta 2 MB', () => {
    for (const tipo of ['image/jpeg', 'image/png', 'image/webp']) {
      expect(validarImagen({ tipo, bytes: 2 * 1024 * 1024 })).toEqual({ valida: true })
    }
  })

  it('rechaza otros formatos', () => {
    expect(validarImagen({ tipo: 'image/gif', bytes: 1000 })).toEqual({
      valida: false,
      motivo: 'formato',
    })
    expect(validarImagen({ tipo: 'application/pdf', bytes: 1000 })).toMatchObject({
      motivo: 'formato',
    })
  })

  it('rechaza más de 2 MB y archivos vacíos', () => {
    expect(validarImagen({ tipo: 'image/png', bytes: 2 * 1024 * 1024 + 1 })).toEqual({
      valida: false,
      motivo: 'tamano',
    })
    expect(validarImagen({ tipo: 'image/png', bytes: 0 })).toMatchObject({ motivo: 'tamano' })
  })
})

describe('recorteCuadrado', () => {
  it('recorta el centro de una imagen apaisada', () => {
    expect(recorteCuadrado(1000, 600)).toEqual({ x: 200, y: 0, lado: 600 })
  })

  it('recorta el centro de una imagen vertical', () => {
    expect(recorteCuadrado(600, 1000)).toEqual({ x: 0, y: 200, lado: 600 })
  })

  it('deja una imagen cuadrada entera', () => {
    expect(recorteCuadrado(300, 300)).toEqual({ x: 0, y: 0, lado: 300 })
  })

  it('la imagen final es de 256 px', () => {
    expect(LADO_AVATAR).toBe(256)
  })
})

describe('rutaAvatar', () => {
  it('guarda la imagen en la carpeta del usuario', () => {
    expect(rutaAvatar('abc-123')).toBe('abc-123/avatar')
  })
})
