// Constantes de negocio aisladas en un único lugar (specs/000-vision, "Configuración").
// Los valores configurables (plazo de corrección, fechas del periodo) viven en la tabla `config`;
// aquí van los valores por defecto y los fijos de la v1.

export const ZONA_HORARIA = 'Europe/Madrid'

/** Horas antes del inicio de la sesión hasta las que el alumno puede avisar (RN25). */
export const PLAZO_AVISO_HORAS = 2

/** Horas por defecto que tiene el profesor para corregir una lista (RN5). Configurable. */
export const PLAZO_CORRECCION_HORAS_POR_DEFECTO = 24

/** Edad a partir de la cual el alumno no necesita tutor (RN10). */
export const MAYORIA_DE_EDAD = 18

const FORMATO_FECHA = /^(\d{4})-(\d{2})-(\d{2})$/

function partesFecha(fecha: string): [number, number, number] {
  const m = FORMATO_FECHA.exec(fecha)
  if (!m) throw new Error(`Fecha con formato inválido (se espera AAAA-MM-DD): ${fecha}`)
  return [Number(m[1]), Number(m[2]), Number(m[3])]
}

/** ¿Es menor de edad en la fecha `hoy`? Ambas en formato AAAA-MM-DD. */
export function esMenorDeEdad(nacimiento: string, hoy: string): boolean {
  const [ny, nm, nd] = partesFecha(nacimiento)
  const [hy, hm, hd] = partesFecha(hoy)
  let edad = hy - ny
  if (hm < nm || (hm === nm && hd < nd)) edad -= 1
  return edad < MAYORIA_DE_EDAD
}
