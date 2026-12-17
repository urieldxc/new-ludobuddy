import { describe, expect, it } from 'vitest'
import { seccionesDe } from './navegacion'

const textos = (rol: Parameters<typeof seccionesDe>[0]) => seccionesDe(rol).map((s) => s.texto)
const rutas = (rol: Parameters<typeof seccionesDe>[0]) => seccionesDe(rol).map((s) => s.ruta)

describe('seccionesDe (spec 010, R1)', () => {
  it('el Dean ve cinco entradas y ninguna suelta de las antiguas (CA1)', () => {
    expect(textos('dean')).toEqual(['Inicio', 'Pasar lista', 'Personas', 'Clases', 'Seguimiento'])
    for (const antigua of [
      'Alumnos',
      'Niveles',
      'Festivos',
      'Pruebas',
      'Dashboard',
      'Reportes',
      'Ajustes',
    ]) {
      expect(textos('dean')).not.toContain(antigua)
    }
  })

  it('el Rector añade Ajustes (CA2)', () => {
    expect(textos('rector')).toEqual([
      'Inicio',
      'Pasar lista',
      'Personas',
      'Clases',
      'Seguimiento',
      'Ajustes',
    ])
  })

  it('el profesor ve Inicio, Pasar lista y Mis alumnos, y no Personas (CA3)', () => {
    expect(textos('profesor')).toEqual(['Inicio', 'Pasar lista', 'Mis alumnos'])
    expect(rutas('profesor')).not.toContain('/personas')
  })

  it('el alumno no cambia', () => {
    expect(textos('alumno')).toEqual(['Inicio', 'Mis clases', 'Mi asistencia', 'Recuperar'])
  })

  it('las rutas son las de la entrada, sin repetirse', () => {
    expect(rutas('rector')).toEqual([
      '/',
      '/asistencia',
      '/personas',
      '/clases',
      '/seguimiento',
      '/ajustes',
    ])
    expect(rutas('profesor')).toEqual(['/', '/asistencia', '/mis-alumnos'])
  })

  it('cada entrada (salvo Inicio) lleva su frase para las tarjetas de Inicio (R5)', () => {
    for (const rol of ['rector', 'dean', 'profesor', 'alumno'] as const) {
      for (const s of seccionesDe(rol).filter((x) => x.ruta !== '/')) {
        expect(s.ayuda.length).toBeGreaterThan(0)
      }
    }
  })
})
