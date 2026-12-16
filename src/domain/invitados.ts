export type DatosInvitado = {
  nombre: string
  correo: string
  telefono: string
  /** Día de la clase de prueba, AAAA-MM-DD. */
  diaClase: string
}

const CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const FECHA = /^\d{4}-\d{2}-\d{2}$/

export const normalizarCorreo = (correo: string) => correo.trim().toLowerCase()

/** Solo dígitos y sin el prefijo de España (+34 o 0034), para detectar repetidos. */
export function normalizarTelefono(telefono: string): string {
  const digitos = telefono.replace(/\D/g, '')
  if (digitos.startsWith('0034')) return digitos.slice(4)
  if (digitos.startsWith('34') && digitos.length === 11) return digitos.slice(2)
  return digitos
}

/**
 * Valida el alta de un invitado a clase de prueba (spec 003: R7, CA9). Cada invitado solo
 * dispone de una clase de prueba: el correo y el teléfono no pueden repetirse.
 */
export function validarInvitado(
  d: DatosInvitado,
  hoy: string,
  existentes: { correos: readonly string[]; telefonos: readonly string[] },
): string[] {
  const errores: string[] = []
  if (!d.nombre.trim()) errores.push('Falta el nombre.')

  if (!d.correo.trim()) errores.push('Falta el correo.')
  else if (!CORREO.test(d.correo.trim())) errores.push('El correo no es válido.')

  const telefono = normalizarTelefono(d.telefono)
  if (!d.telefono.trim()) errores.push('Falta el teléfono.')
  else if (telefono.length < 9) errores.push('El teléfono no es válido.')

  if (!d.diaClase) errores.push('Falta el día de la clase de prueba.')
  else if (!FECHA.test(d.diaClase) || d.diaClase < hoy) {
    errores.push('El día de la clase de prueba no puede ser pasado.')
  }

  if (existentes.correos.map(normalizarCorreo).includes(normalizarCorreo(d.correo))) {
    errores.push('Ya hay un invitado con ese correo.')
  }
  if (telefono && existentes.telefonos.map(normalizarTelefono).includes(telefono)) {
    errores.push('Ya hay un invitado con ese teléfono.')
  }
  return errores
}

/** Al marcar la asistencia de un invitado menor, el profesor anota el consentimiento y el contacto del tutor (R9, CA10). */
export function validarAsistenciaInvitado(d: {
  asistio: boolean
  esMenor: boolean
  tutor?: { consentimiento: boolean; contacto: string }
}): string[] {
  if (!d.asistio || !d.esMenor) return []
  const errores: string[] = []
  if (!d.tutor?.consentimiento) errores.push('Falta el consentimiento del tutor.')
  if (!d.tutor?.contacto?.trim()) errores.push('Falta el contacto del tutor.')
  return errores
}
