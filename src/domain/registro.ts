import { esMenorDeEdad } from './constantes'

/** Roles que una persona puede elegir al registrarse. El Rector nunca (CA7). */
export const ROLES_REGISTRABLES = ['dean', 'profesor', 'alumno'] as const
export type RolRegistrable = (typeof ROLES_REGISTRABLES)[number]

export const CONTRASENA_MINIMA = 8

export type DatosTutor = {
  nombre: string
  contacto: string
  consentimiento: boolean
}

export type DatosRegistro = {
  nombre: string
  correo: string
  telefono: string
  contrasena: string
  /** AAAA-MM-DD */
  nacimiento: string
  rol: RolRegistrable
  academiaId: string
  tutor?: DatosTutor
}

export type CampoRegistro =
  | 'nombre'
  | 'correo'
  | 'telefono'
  | 'contrasena'
  | 'nacimiento'
  | 'rol'
  | 'academiaId'
  | 'tutorNombre'
  | 'tutorContacto'
  | 'tutorConsentimiento'

export type ResultadoRegistro = {
  ok: boolean
  errores: Partial<Record<CampoRegistro, string>>
}

const CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const FECHA = /^\d{4}-\d{2}-\d{2}$/

function vacio(valor: string | undefined): boolean {
  return !valor || valor.trim().length === 0
}

/** Valida el formulario de registro (spec 001: CA1, CA4, CA7, R5). `hoy` en AAAA-MM-DD. */
export function validarRegistro(datos: DatosRegistro, hoy: string): ResultadoRegistro {
  const errores: ResultadoRegistro['errores'] = {}

  if (vacio(datos.nombre)) errores.nombre = 'Escribe tu nombre.'
  if (vacio(datos.correo)) errores.correo = 'Escribe tu correo.'
  else if (!CORREO.test(datos.correo.trim())) errores.correo = 'El correo no es válido.'
  if (vacio(datos.telefono)) errores.telefono = 'Escribe tu teléfono.'
  if ((datos.contrasena ?? '').length < CONTRASENA_MINIMA) {
    errores.contrasena = `La contraseña necesita al menos ${CONTRASENA_MINIMA} caracteres.`
  }
  if (!(ROLES_REGISTRABLES as readonly string[]).includes(datos.rol)) {
    errores.rol = 'Elige Dean, profesor o alumno.'
  }
  if (vacio(datos.academiaId)) errores.academiaId = 'Elige tu academia.'

  const fechaValida = FECHA.test(datos.nacimiento ?? '') && datos.nacimiento <= hoy
  if (!fechaValida) errores.nacimiento = 'Indica una fecha de nacimiento válida.'

  if (fechaValida && datos.rol === 'alumno' && esMenorDeEdad(datos.nacimiento, hoy)) {
    if (vacio(datos.tutor?.nombre)) errores.tutorNombre = 'Indica el nombre del tutor.'
    if (vacio(datos.tutor?.contacto)) errores.tutorContacto = 'Indica el contacto del tutor.'
    if (!datos.tutor?.consentimiento) {
      errores.tutorConsentimiento = 'Hace falta el consentimiento del tutor.'
    }
  }

  return { ok: Object.keys(errores).length === 0, errores }
}
