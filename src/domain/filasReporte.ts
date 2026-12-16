import type { ResumenAlumno } from './dashboard'
import type { ResumenAcademia } from './comparativa'
import type { ValorCsv } from './csv'

export type Fila = Record<string, ValorCsv>

const fecha = (f: string) => f.split('-').reverse().join('/')
const redondear = (n: number | null) => (n === null ? null : Math.round(n * 10) / 10)
const estado = (e: 'presente' | 'ausente') => (e === 'presente' ? 'Presente' : 'Ausente')
const aviso = (e: 'presente' | 'ausente', conAviso: boolean) =>
  e === 'presente' ? '' : conAviso ? 'Con aviso' : 'Sin aviso'

type EntradaLista =
  | {
      clase: 'alumno'
      nombre: string
      tipo: 'regular' | 'recuperacion'
      estado: 'presente' | 'ausente'
      conAviso: boolean
    }
  | { clase: 'invitado'; nombre: string; asistio: boolean | null }

/** Lista de una sesión: alumnos, recuperaciones e invitados marcados como tales (spec 006: CA1, R2). */
export function filasListaSesion(entradas: readonly EntradaLista[]): Fila[] {
  return entradas.map((e) =>
    e.clase === 'invitado'
      ? {
          nombre: e.nombre,
          tipo: 'Invitado',
          estado: e.asistio ? 'Presente' : 'Ausente',
          aviso: '',
        }
      : {
          nombre: e.nombre,
          tipo: e.tipo === 'recuperacion' ? 'Recuperación' : 'Alumno',
          estado: estado(e.estado),
          aviso: aviso(e.estado, e.conAviso),
        },
  )
}

/** Asistencia de una clase en un rango, ordenada por fecha y nombre. */
export function filasAsistenciaClase(
  entradas: readonly {
    fecha: string
    nombre: string
    tipo: 'regular' | 'recuperacion' | 'invitado'
    estado: 'presente' | 'ausente'
    conAviso: boolean
  }[],
): Fila[] {
  return [...entradas]
    .sort((a, b) => a.fecha.localeCompare(b.fecha) || a.nombre.localeCompare(b.nombre, 'es'))
    .map((e) => ({
      fecha: fecha(e.fecha),
      nombre: e.nombre,
      tipo:
        e.tipo === 'invitado' ? 'Invitado' : e.tipo === 'recuperacion' ? 'Recuperación' : 'Alumno',
      estado: estado(e.estado),
      aviso: e.tipo === 'invitado' ? '' : aviso(e.estado, e.conAviso),
    }))
}

const datosResumen = (r: ResumenAlumno): Fila => ({
  suscritas: r.suscritas,
  asistidas: r.asistidas,
  porcentaje: redondear(r.porcentaje),
  ausencias_con_aviso: r.ausenciasConAviso,
  ausencias_sin_aviso: r.ausenciasSinAviso,
  generados: r.generados,
  usados: r.usados,
  recuperaciones: r.recuperacionesRealizadas,
  saldo: r.saldo,
})

/** Dashboard de academia: datos agregados por alumno, sin datos personales. */
export function filasDashboard(
  alumnos: readonly { nombre: string; resumen: ResumenAlumno }[],
): Fila[] {
  return alumnos.map((a) => ({ nombre: a.nombre, ...datosResumen(a.resumen) }))
}

export type DatosAlumno = {
  nombre: string
  correo: string
  telefono: string
  nacimiento: string
  tutor: { nombre: string; contacto: string } | null
  /** null si el alumno no tiene ficha en el periodo: se exporta como No. */
  ludosportPlus: boolean | null
  federado: boolean | null
}

const datosPersonales = (a: DatosAlumno): Fila => ({
  correo: a.correo,
  telefono: a.telefono,
  nacimiento: fecha(a.nacimiento),
  tutor_nombre: a.tutor?.nombre ?? null,
  tutor_contacto: a.tutor?.contacto ?? null,
  ludosport_plus: a.ludosportPlus === true,
  federado: a.federado === true,
})

/** Ficha de un alumno: datos personales y su resumen del periodo (solo Dean y Rector). */
export function filasFicha(alumno: DatosAlumno, resumen: ResumenAlumno): Fila {
  return { nombre: alumno.nombre, ...datosPersonales(alumno), ...datosResumen(resumen) }
}

/** Listado de alumnos con Ludosport+ y federado del periodo elegido (CA7). */
export function filasListadoAlumnos(alumnos: readonly DatosAlumno[]): Fila[] {
  return alumnos.map((a) => ({ nombre: a.nombre, ...datosPersonales(a) }))
}

/** Comparativa entre academias (R9). */
export function filasComparativa(
  academias: readonly (Omit<ResumenAcademia, 'academiaId'> & { nombre: string })[],
): Fila[] {
  return academias.map((a) => ({
    academia: a.nombre,
    alumnos: a.alumnos,
    asistencia_media: redondear(a.porcentajeMedio),
    ausencias_con_aviso: a.ausenciasConAviso,
    ausencias_sin_aviso: a.ausenciasSinAviso,
    recuperables_pendientes: a.recuperablesPendientes,
  }))
}

/** "Clases de prueba sin apuntar" (R10). */
export function filasPruebasSinApuntar(
  invitados: readonly {
    nombre: string
    correo: string
    telefono: string
    dia: string
    asistio: boolean | null
  }[],
): Fila[] {
  return invitados.map((i) => ({
    nombre: i.nombre,
    correo: i.correo,
    telefono: i.telefono,
    dia: fecha(i.dia),
    asistio: i.asistio,
  }))
}
