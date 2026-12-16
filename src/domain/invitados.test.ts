import { describe, expect, it } from 'vitest'
import {
  normalizarCorreo,
  normalizarTelefono,
  validarAsistenciaInvitado,
  validarInvitado,
} from './invitados'

const HOY = '2026-12-16'
const sinExistentes = { correos: [], telefonos: [] }
const ok = {
  nombre: 'Luis Gil',
  correo: 'luis@correo.es',
  telefono: '600 123 456',
  diaClase: '2026-12-21',
}

describe('normalizar', () => {
  it('el correo va en minúsculas y sin espacios', () => {
    expect(normalizarCorreo('  Luis@Correo.ES ')).toBe('luis@correo.es')
  })

  it('el teléfono deja solo dígitos y quita el prefijo de España', () => {
    expect(normalizarTelefono('600 123 456')).toBe('600123456')
    expect(normalizarTelefono('+34 600-123-456')).toBe('600123456')
    expect(normalizarTelefono('0034600123456')).toBe('600123456')
  })
})

describe('validarInvitado (R7, CA9)', () => {
  it('acepta un invitado con todos los datos', () => {
    expect(validarInvitado(ok, HOY, sinExistentes)).toEqual([])
  })

  it('exige nombre, correo, teléfono y día de la clase de prueba', () => {
    const e = validarInvitado(
      { nombre: '', correo: '', telefono: '', diaClase: '' },
      HOY,
      sinExistentes,
    )
    expect(e).toEqual([
      'Falta el nombre.',
      'Falta el correo.',
      'Falta el teléfono.',
      'Falta el día de la clase de prueba.',
    ])
  })

  it('rechaza correo mal formado, teléfono corto y un día pasado', () => {
    const e = validarInvitado(
      { ...ok, correo: 'luis@', telefono: '123', diaClase: '2026-12-01' },
      HOY,
      sinExistentes,
    )
    expect(e).toEqual([
      'El correo no es válido.',
      'El teléfono no es válido.',
      'El día de la clase de prueba no puede ser pasado.',
    ])
  })

  it('impide repetir el correo o el teléfono, aunque cambie el formato (CA9)', () => {
    const e = validarInvitado(ok, HOY, { correos: ['LUIS@correo.es'], telefonos: ['+34600123456'] })
    expect(e).toEqual([
      'Ya hay un invitado con ese correo.',
      'Ya hay un invitado con ese teléfono.',
    ])
  })
})

describe('validarAsistenciaInvitado (R9, CA10)', () => {
  it('un invitado adulto no necesita tutor', () => {
    expect(validarAsistenciaInvitado({ asistio: true, esMenor: false })).toEqual([])
  })

  it('un menor que asiste necesita consentimiento y contacto del tutor', () => {
    expect(validarAsistenciaInvitado({ asistio: true, esMenor: true })).toEqual([
      'Falta el consentimiento del tutor.',
      'Falta el contacto del tutor.',
    ])
    expect(
      validarAsistenciaInvitado({
        asistio: true,
        esMenor: true,
        tutor: { consentimiento: true, contacto: '600999888' },
      }),
    ).toEqual([])
  })

  it('un menor que no asiste no necesita datos del tutor', () => {
    expect(validarAsistenciaInvitado({ asistio: false, esMenor: true })).toEqual([])
  })
})
