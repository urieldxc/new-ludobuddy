/** Datos que una persona puede pedir cambiar (spec 008, R1). */
export type DatosPersonales = {
  nombre: string
  telefono: string
  /** AAAA-MM-DD */
  nacimiento: string
}

export type CampoCambio = keyof DatosPersonales

export type ResultadoCambio = {
  ok: boolean
  errores: Partial<Record<CampoCambio | 'formulario', string>>
}

export type Diferencia = {
  campo: CampoCambio
  etiqueta: string
  antes: string
  despues: string
}

const ETIQUETAS: Record<CampoCambio, string> = {
  nombre: 'Nombre',
  telefono: 'Teléfono',
  nacimiento: 'Fecha de nacimiento',
}

/** Descarta también las fechas que no existen, como el 30 de febrero. */
function esFecha(valor: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(valor)) return false
  const fecha = new Date(`${valor}T00:00:00Z`)
  return !Number.isNaN(fecha.getTime()) && fecha.toISOString().slice(0, 10) === valor
}

/** Lo que cambia entre los datos actuales y los propuestos, sin contar espacios sobrantes (R4). */
export function diferencias(actual: DatosPersonales, propuesto: DatosPersonales): Diferencia[] {
  return (Object.keys(ETIQUETAS) as CampoCambio[])
    .map((campo) => ({
      campo,
      etiqueta: ETIQUETAS[campo],
      antes: actual[campo].trim(),
      despues: propuesto[campo].trim(),
    }))
    .filter((d) => d.antes !== d.despues)
}

/** Valida el formulario de Mi perfil. El servidor repite estas reglas. `hoy` en AAAA-MM-DD. */
export function validarCambio(
  actual: DatosPersonales,
  propuesto: DatosPersonales,
  hoy: string,
): ResultadoCambio {
  const errores: ResultadoCambio['errores'] = {}

  if (!propuesto.nombre.trim()) errores.nombre = 'Escribe tu nombre.'
  // Las altas por CSV no traen teléfono: solo se exige si ya había uno.
  if (!propuesto.telefono.trim() && actual.telefono.trim()) {
    errores.telefono = 'Escribe tu teléfono.'
  }
  if (!esFecha(propuesto.nacimiento) || propuesto.nacimiento > hoy) {
    errores.nacimiento = 'Indica una fecha de nacimiento válida.'
  }
  if (Object.keys(errores).length === 0 && diferencias(actual, propuesto).length === 0) {
    errores.formulario = 'No has cambiado ningún dato.'
  }

  return { ok: Object.keys(errores).length === 0, errores }
}

/** Cómo se enseña un valor: la fecha en DD/MM/AAAA y un aviso si no hay dato. */
export function mostrarValor(campo: CampoCambio, valor: string): string {
  if (campo === 'nacimiento') return valor.split('-').reverse().join('/')
  return valor || 'sin dato'
}
