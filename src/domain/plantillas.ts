export type RolReporte = 'profesor' | 'dean' | 'rector'

export type TipoReporte =
  | 'lista_sesion'
  | 'asistencia_clase'
  | 'ficha_alumno'
  | 'dashboard_academia'
  | 'listado_alumnos'
  | 'pruebas_sin_apuntar'
  | 'comparativa'

export type Columna = {
  clave: string
  etiqueta: string
  /** Dato personal del alumno: solo para Dean y Rector (spec 006, R1, RN16). */
  personal?: boolean
}

export type Plantilla = {
  disponibles: Columna[]
  porDefecto: string[]
  /** El profesor no elige columnas (R8). */
  editable: boolean
}

const c = (clave: string, etiqueta: string, personal = false): Columna => ({
  clave,
  etiqueta,
  personal,
})

const DEFINICION: Record<
  TipoReporte,
  { roles: RolReporte[]; columnas: Columna[]; porDefecto: string[] }
> = {
  lista_sesion: {
    roles: ['profesor', 'dean', 'rector'],
    columnas: [
      c('nombre', 'Nombre'),
      c('tipo', 'Tipo'),
      c('estado', 'Estado'),
      c('aviso', 'Aviso'),
    ],
    porDefecto: ['nombre', 'tipo', 'estado', 'aviso'],
  },
  asistencia_clase: {
    roles: ['profesor', 'dean', 'rector'],
    columnas: [
      c('fecha', 'Fecha'),
      c('nombre', 'Nombre'),
      c('tipo', 'Tipo'),
      c('estado', 'Estado'),
      c('aviso', 'Aviso'),
    ],
    porDefecto: ['fecha', 'nombre', 'tipo', 'estado', 'aviso'],
  },
  ficha_alumno: {
    roles: ['dean', 'rector'],
    columnas: [
      c('nombre', 'Nombre'),
      c('correo', 'Correo', true),
      c('telefono', 'Teléfono', true),
      c('nacimiento', 'Fecha de nacimiento', true),
      c('tutor_nombre', 'Tutor', true),
      c('tutor_contacto', 'Contacto del tutor', true),
      c('ludosport_plus', 'Ludosport+', true),
      c('federado', 'Federado', true),
      c('suscritas', 'Clases suscritas'),
      c('asistidas', 'Clases asistidas'),
      c('porcentaje', 'Asistencia (%)'),
      c('ausencias_con_aviso', 'Ausencias con aviso'),
      c('ausencias_sin_aviso', 'Ausencias sin aviso'),
      c('generados', 'Recuperables generados'),
      c('usados', 'Recuperables usados'),
      c('saldo', 'Recuperaciones pendientes'),
    ],
    porDefecto: [
      'nombre',
      'suscritas',
      'asistidas',
      'porcentaje',
      'ausencias_con_aviso',
      'ausencias_sin_aviso',
      'saldo',
    ],
  },
  dashboard_academia: {
    roles: ['dean', 'rector'],
    columnas: [
      c('nombre', 'Nombre'),
      c('suscritas', 'Clases suscritas'),
      c('asistidas', 'Clases asistidas'),
      c('porcentaje', 'Asistencia (%)'),
      c('ausencias_con_aviso', 'Ausencias con aviso'),
      c('ausencias_sin_aviso', 'Ausencias sin aviso'),
      c('generados', 'Recuperables generados'),
      c('usados', 'Recuperables usados'),
      c('recuperaciones', 'Recuperaciones realizadas'),
      c('saldo', 'Recuperaciones pendientes'),
    ],
    porDefecto: [
      'nombre',
      'suscritas',
      'asistidas',
      'porcentaje',
      'ausencias_con_aviso',
      'ausencias_sin_aviso',
      'recuperaciones',
      'saldo',
    ],
  },
  listado_alumnos: {
    roles: ['dean', 'rector'],
    columnas: [
      c('nombre', 'Nombre'),
      c('correo', 'Correo', true),
      c('telefono', 'Teléfono', true),
      c('nacimiento', 'Fecha de nacimiento', true),
      c('tutor_nombre', 'Tutor', true),
      c('tutor_contacto', 'Contacto del tutor', true),
      c('ludosport_plus', 'Ludosport+', true),
      c('federado', 'Federado', true),
    ],
    porDefecto: ['nombre', 'correo', 'telefono', 'ludosport_plus', 'federado'],
  },
  pruebas_sin_apuntar: {
    roles: ['dean', 'rector'],
    columnas: [
      c('nombre', 'Nombre'),
      c('correo', 'Correo', true),
      c('telefono', 'Teléfono', true),
      c('dia', 'Día de la clase de prueba'),
      c('asistio', 'Asistió'),
    ],
    porDefecto: ['nombre', 'correo', 'telefono', 'dia', 'asistio'],
  },
  comparativa: {
    roles: ['rector'],
    columnas: [
      c('academia', 'Academia'),
      c('alumnos', 'Alumnos activos'),
      c('asistencia_media', 'Asistencia media (%)'),
      c('ausencias_con_aviso', 'Ausencias con aviso'),
      c('ausencias_sin_aviso', 'Ausencias sin aviso'),
      c('recuperables_pendientes', 'Recuperables pendientes'),
    ],
    porDefecto: [
      'academia',
      'alumnos',
      'asistencia_media',
      'ausencias_con_aviso',
      'ausencias_sin_aviso',
      'recuperables_pendientes',
    ],
  },
}

/** Tipos de reporte que un rol puede exportar (spec 006, R3). */
export function tiposPermitidos(rol: RolReporte): TipoReporte[] {
  return (Object.keys(DEFINICION) as TipoReporte[]).filter((t) => DEFINICION[t].roles.includes(rol))
}

/** Plantilla de un reporte para un rol, o null si ese rol no puede exportarlo. */
export function plantilla(tipo: TipoReporte, rol: RolReporte): Plantilla | null {
  const d = DEFINICION[tipo]
  if (!d.roles.includes(rol)) return null
  return {
    disponibles: d.columnas.filter((col) => !col.personal || rol !== 'profesor'),
    porDefecto: d.porDefecto,
    editable: rol !== 'profesor',
  }
}

/**
 * Columnas finales de un reporte (R1, R8, CA3, CA8). El profesor recibe siempre la plantilla por
 * defecto, sin datos personales; Dean y Rector eligen dentro de lo disponible, en el orden de la
 * plantilla. Se ignoran las claves desconocidas y, si no queda ninguna, se usa la plantilla.
 */
export function columnasPermitidas(
  tipo: TipoReporte,
  rol: RolReporte,
  pedidas?: readonly string[],
): string[] {
  const p = plantilla(tipo, rol)
  if (!p) return []
  if (!p.editable || !pedidas) return p.porDefecto
  const elegidas = p.disponibles.map((col) => col.clave).filter((k) => pedidas.includes(k))
  return elegidas.length > 0 ? elegidas : p.porDefecto
}
