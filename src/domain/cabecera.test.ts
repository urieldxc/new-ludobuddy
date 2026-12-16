import { describe, expect, it } from 'vitest'
import { cabeceraReporte, nombreArchivo } from './cabecera'

const base = {
  academia: 'La orden del fuego',
  ambito: 'Clase Esgrima lunes',
  periodo: { nombre: '2026-2027', inicio: '2026-09-01', fin: '2027-08-31' },
  generado: new Date('2026-12-16T10:30:00Z'), // 11:30 en Madrid (invierno)
}

describe('cabeceraReporte (R4, CA5)', () => {
  it('indica academia, ámbito, periodo, rango y fecha y hora de generación en hora de Madrid', () => {
    const c = cabeceraReporte({ ...base, desde: '2026-10-01', hasta: '2026-10-31' })
    expect(c).toEqual({
      academia: 'La orden del fuego',
      ambito: 'Clase Esgrima lunes',
      periodo: '2026-2027',
      rango: '01/10/2026 – 31/10/2026',
      generadoEn: '16/12/2026 11:30',
    })
  })

  it('sin rango usa el periodo completo', () => {
    expect(cabeceraReporte(base).rango).toBe('01/09/2026 – 31/08/2027')
  })

  it('con un solo extremo completa el otro con el del periodo', () => {
    expect(cabeceraReporte({ ...base, desde: '2026-11-01' }).rango).toBe('01/11/2026 – 31/08/2027')
    expect(cabeceraReporte({ ...base, hasta: '2026-11-30' }).rango).toBe('01/09/2026 – 30/11/2026')
  })

  it('un rango fuera del periodo se muestra tal cual, sin recortarlo', () => {
    expect(cabeceraReporte({ ...base, desde: '2025-09-01', hasta: '2026-08-31' }).rango).toBe(
      '01/09/2025 – 31/08/2026',
    )
  })

  it('en verano la hora de Madrid es UTC+2', () => {
    const c = cabeceraReporte({ ...base, generado: new Date('2026-07-01T10:30:00Z') })
    expect(c.generadoEn).toBe('01/07/2026 12:30')
  })
})

describe('nombreArchivo (R7)', () => {
  it('compone un nombre automático sin acentos, espacios ni símbolos', () => {
    const n = nombreArchivo({
      tipo: 'asistencia_clase',
      ambito: 'Clase Esgrima lunes / Ñandú',
      desde: '2026-10-01',
      hasta: '2026-10-31',
      generado: base.generado,
      extension: 'csv',
    })
    expect(n).toBe(
      'asistencia-clase_clase-esgrima-lunes-nandu_2026-10-01_2026-10-31_20261216-1130.csv',
    )
  })

  it('sin rango omite las fechas', () => {
    const n = nombreArchivo({
      tipo: 'comparativa',
      ambito: 'Todas',
      generado: base.generado,
      extension: 'pdf',
    })
    expect(n).toBe('comparativa_todas_20261216-1130.pdf')
  })

  it('un ámbito vacío o solo símbolos no deja guiones sueltos', () => {
    const n = nombreArchivo({
      tipo: 'lista_sesion',
      ambito: '???',
      generado: base.generado,
      extension: 'csv',
    })
    expect(n).toBe('lista-sesion_20261216-1130.csv')
  })
})
