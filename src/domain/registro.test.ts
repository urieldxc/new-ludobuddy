import { describe, expect, it } from 'vitest'
import { validarRegistro, type DatosRegistro } from './registro'

const HOY = '2026-12-15'

const adulto: DatosRegistro = {
  nombre: 'Ana Pérez',
  correo: 'ana@correo.es',
  telefono: '600123456',
  contrasena: 'secreta123',
  nacimiento: '2000-05-01',
  rol: 'alumno',
  academiaId: 'academia-1',
}

describe('validarRegistro', () => {
  it('acepta un alumno adulto con todos los datos', () => {
    expect(validarRegistro(adulto, HOY)).toEqual({ ok: true, errores: {} })
  })

  it('exige los campos obligatorios (CA1)', () => {
    const r = validarRegistro(
      { ...adulto, nombre: ' ', correo: '', telefono: '', nacimiento: '', academiaId: '' },
      HOY,
    )
    expect(r.ok).toBe(false)
    expect(Object.keys(r.errores).sort()).toEqual([
      'academiaId',
      'correo',
      'nacimiento',
      'nombre',
      'telefono',
    ])
  })

  it('rechaza un correo mal formado', () => {
    expect(validarRegistro({ ...adulto, correo: 'ana@' }, HOY).errores.correo).toBeDefined()
  })

  it('exige contraseña de 8 o más caracteres (R5)', () => {
    expect(
      validarRegistro({ ...adulto, contrasena: '1234567' }, HOY).errores.contrasena,
    ).toBeDefined()
    expect(validarRegistro({ ...adulto, contrasena: '12345678' }, HOY).ok).toBe(true)
  })

  it('no permite registrarse como rector (CA7)', () => {
    const r = validarRegistro({ ...adulto, rol: 'rector' as never }, HOY)
    expect(r.errores.rol).toBeDefined()
  })

  it('rechaza una fecha de nacimiento futura o inválida', () => {
    expect(
      validarRegistro({ ...adulto, nacimiento: '2027-01-01' }, HOY).errores.nacimiento,
    ).toBeDefined()
    expect(
      validarRegistro({ ...adulto, nacimiento: '01/05/2000' }, HOY).errores.nacimiento,
    ).toBeDefined()
  })

  describe('alumno menor de 18 años (CA4)', () => {
    const menor: DatosRegistro = { ...adulto, nacimiento: '2010-03-10' }

    it('exige nombre, contacto y consentimiento del tutor', () => {
      const r = validarRegistro(menor, HOY)
      expect(r.ok).toBe(false)
      expect(r.errores.tutorNombre).toBeDefined()
      expect(r.errores.tutorContacto).toBeDefined()
      expect(r.errores.tutorConsentimiento).toBeDefined()
    })

    it('acepta con los datos del tutor y el consentimiento', () => {
      const r = validarRegistro(
        {
          ...menor,
          tutor: { nombre: 'Luis Pérez', contacto: '600999888', consentimiento: true },
        },
        HOY,
      )
      expect(r.ok).toBe(true)
    })

    it('rechaza si el consentimiento no está marcado', () => {
      const r = validarRegistro(
        {
          ...menor,
          tutor: { nombre: 'Luis Pérez', contacto: '600999888', consentimiento: false },
        },
        HOY,
      )
      expect(r.errores.tutorConsentimiento).toBeDefined()
    })

    it('cumplir 18 hoy no exige tutor', () => {
      expect(validarRegistro({ ...adulto, nacimiento: '2008-12-15' }, HOY).ok).toBe(true)
    })
  })

  it('un profesor o Dean menor de edad no necesita tutor (el tutor solo aplica a alumnos)', () => {
    expect(validarRegistro({ ...adulto, rol: 'profesor', nacimiento: '2010-03-10' }, HOY).ok).toBe(
      true,
    )
  })
})
