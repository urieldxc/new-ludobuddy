import type { Rol } from '../lib/auth/contexto'
import type { Icono } from '../ui/IconoSeccion'

export interface Seccion {
  ruta: string
  texto: string
  icono: Icono
  /** Frase corta para la tarjeta de acceso rápido del inicio. */
  ayuda: string
}

/**
 * Secciones del menú según el rol, en el orden en que se muestran (spec 010, R1).
 * Lo que antes eran entradas sueltas son pestañas dentro de estas.
 */
export function seccionesDe(rol: Rol): Seccion[] {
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
    return s
  }
  s.push({
    ruta: '/asistencia',
    texto: 'Pasar lista',
    icono: 'lista',
    ayuda: 'Marca presentes y ausentes',
  })
  if (rol === 'profesor') {
    s.push({
      ruta: '/mis-alumnos',
      texto: 'Mis alumnos',
      icono: 'niveles',
      ayuda: 'Propón ascensos tras un examen',
    })
    return s
  }
  s.push(
    {
      ruta: '/personas',
      texto: 'Personas',
      icono: 'personas',
      ayuda: 'Alumnos, equipo y aprobaciones',
    },
    { ruta: '/clases', texto: 'Clases', icono: 'clases', ayuda: 'Horarios, sesiones y festivos' },
    {
      ruta: '/seguimiento',
      texto: 'Seguimiento',
      icono: 'dashboard',
      ayuda: 'Dashboard y reportes',
    },
  )
  if (rol === 'rector') {
    s.push({
      ruta: '/ajustes',
      texto: 'Ajustes',
      icono: 'ajustes',
      ayuda: 'Academias y periodos',
    })
  }
  return s
}
