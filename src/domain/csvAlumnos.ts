import { esMenorDeEdad } from './constantes'

/** Fila del CSV con las cabeceras ya normalizadas (minúsculas, sin acentos). */
export type FilaCsv = Record<string, string | undefined>

export type ContextoCsv = {
  /** AAAA-MM-DD, hoy en Europa/Madrid. */
  hoy: string
  /** Nombres de las clases de la academia. */
  clases: readonly string[]
  /** Correos que ya tienen cuenta. */
  correosExistentes: readonly string[]
}

export type AlumnoCsv = {
  nombre: string
  correo: string
  nacimiento: string
  telefono: string
  clases: string[]
  tutor?: { nombre: string; contacto: string; consentimiento: boolean }
}

export type ResultadoFila = { fila: number; errores: string[] }

export type ResultadoCsv = {
  filas: ResultadoFila[]
  validas: AlumnoCsv[]
  resumen: { total: number; validas: number; conErrores: number }
}

export const COLUMNAS_OBLIGATORIAS = ['nombre', 'correo', 'nacimiento'] as const

const CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const FECHA = /^\d{4}-\d{2}-\d{2}$/
const AFIRMATIVO = new Set(['si', 'sí', 'true', '1', 'x', 'yes'])

const limpio = (v: string | undefined) => (v ?? '').trim()
const minusculas = (v: string) => v.trim().toLowerCase()

/**
 * Valida las filas de un CSV de alumnos (spec 002: R3, R5, R6) y devuelve el resumen por fila.
 * Las filas se numeran desde la 2, porque la 1 es la cabecera.
 */
export function validarFilasAlumnos(filas: readonly FilaCsv[], ctx: ContextoCsv): ResultadoCsv {
  const existentes = new Set(ctx.correosExistentes.map(minusculas))
  const clasesPorNombre = new Map(ctx.clases.map((c) => [minusculas(c), c]))
  const vistos = new Set<string>()
  const resultado: ResultadoFila[] = []
  const validas: AlumnoCsv[] = []

  filas.forEach((f, i) => {
    const errores: string[] = []
    const nombre = limpio(f.nombre)
    const correo = limpio(f.correo)
    const nacimiento = limpio(f.nacimiento)

    if (!nombre) errores.push('Falta el nombre.')
    if (!correo) errores.push('Falta el correo.')
    else if (!CORREO.test(correo)) errores.push('El correo no es válido.')
    else if (vistos.has(minusculas(correo))) errores.push('El correo está repetido en el archivo.')
    else if (existentes.has(minusculas(correo)))
      errores.push('Ya existe una cuenta con ese correo.')
    if (correo) vistos.add(minusculas(correo))

    let fechaValida = false
    if (!nacimiento) errores.push('Falta la fecha de nacimiento.')
    else if (!FECHA.test(nacimiento) || nacimiento > ctx.hoy) {
      errores.push('La fecha debe ser AAAA-MM-DD y no futura.')
    } else fechaValida = true

    const clases: string[] = []
    for (const nombreClase of limpio(f.clases)
      .split(';')
      .map((c) => c.trim())
      .filter(Boolean)) {
      const existente = clasesPorNombre.get(minusculas(nombreClase))
      if (existente) clases.push(existente)
      else errores.push(`La clase "${nombreClase}" no existe.`)
    }

    let tutor: AlumnoCsv['tutor']
    if (fechaValida && esMenorDeEdad(nacimiento, ctx.hoy)) {
      const tNombre = limpio(f.tutor_nombre)
      const tContacto = limpio(f.tutor_contacto)
      const consentimiento = AFIRMATIVO.has(minusculas(f.tutor_consentimiento ?? ''))
      if (!tNombre) errores.push('Falta el nombre del tutor.')
      if (!tContacto) errores.push('Falta el contacto del tutor.')
      if (!consentimiento) errores.push('Falta el consentimiento del tutor.')
      tutor = { nombre: tNombre, contacto: tContacto, consentimiento }
    }

    resultado.push({ fila: i + 2, errores })
    if (errores.length === 0) {
      validas.push({
        nombre,
        correo,
        nacimiento,
        telefono: limpio(f.telefono),
        clases,
        ...(tutor ? { tutor } : {}),
      })
    }
  })

  return {
    filas: resultado,
    validas,
    resumen: {
      total: filas.length,
      validas: validas.length,
      conErrores: filas.length - validas.length,
    },
  }
}
