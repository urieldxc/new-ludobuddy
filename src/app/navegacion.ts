import type { Rol } from '../lib/auth/contexto'
import type { Icono } from '../ui/IconoSeccion'

export interface Seccion {
  ruta: string
  texto: string
  icono: Icono
  /** Frase corta para la tarjeta de acceso rápido del inicio. */
  ayuda: string
}

/** Secciones del menú según el rol, en el orden en que se muestran. */
export function seccionesDe(rol: Rol): Seccion[] {
  const gestiona = rol === 'rector' || rol === 'dean'
  const s: Seccion[] = [{ ruta: '/', texto: 'Inicio', icono: 'inicio', ayuda: '' }]
  if (rol === 'alumno') {
    s.push(
      {
        ruta: '/mis-clases',
        texto: 'Mis clases',
        icono: 'clases',
        ayuda: 'Tus clases y avisos de ausencia',
      },
      {
        ruta: '/mi-asistencia',
        texto: 'Mi asistencia',
        icono: 'asistencia',
        ayuda: 'Tu porcentaje e historial',
      },
      {
        ruta: '/recuperaciones',
        texto: 'Recuperar',
        icono: 'recuperar',
        ayuda: 'Apúntate a recuperar clases',
      },
    )
  } else {
    s.push(
      {
        ruta: '/asistencia',
        texto: 'Pasar lista',
        icono: 'lista',
        ayuda: 'Marca presentes y ausentes',
      },
      {
        ruta: '/niveles',
        texto: 'Niveles',
        icono: 'niveles',
        ayuda: 'Formas, rangos y exámenes',
      },
      { ruta: '/reportes', texto: 'Reportes', icono: 'reportes', ayuda: 'Descarga CSV y PDF' },
    )
  }
  if (gestiona) {
    s.push(
      {
        ruta: '/dashboard',
        texto: 'Dashboard',
        icono: 'dashboard',
        ayuda: 'Asistencia de un vistazo',
      },
      {
        ruta: '/personas',
        texto: 'Personas',
        icono: 'personas',
        ayuda: 'Aprueba altas y gestiona roles',
      },
    )
  }
  if (rol === 'rector') {
    s.push({
      ruta: '/academias',
      texto: 'Academias',
      icono: 'academias',
      ayuda: 'Crea y edita academias',
    })
  }
  if (gestiona) {
    s.push(
      { ruta: '/clases', texto: 'Clases', icono: 'clases', ayuda: 'Horarios y sesiones' },
      { ruta: '/alumnos', texto: 'Alumnos', icono: 'alumnos', ayuda: 'Altas y datos de alumnos' },
      { ruta: '/festivos', texto: 'Festivos', icono: 'festivos', ayuda: 'Días sin clase' },
      {
        ruta: '/invitados',
        texto: 'Pruebas',
        icono: 'pruebas',
        ayuda: 'Clases de prueba sin apuntar',
      },
    )
  }
  if (rol === 'rector') {
    s.push({
      ruta: '/periodos',
      texto: 'Periodos',
      icono: 'periodos',
      ayuda: 'Temporadas y suscripciones',
    })
  }
  return s
}
