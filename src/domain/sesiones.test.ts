import { describe, expect, it } from 'vitest'
import { generarSesiones, type Periodo } from './sesiones'

// Periodo 2026-2027: septiembre a agosto (agosto libre).
const PERIODO: Periodo = { inicio: '2026-09-01', fin: '2027-08-31' }
const LUNES = 1
const DOMINGO = 7

describe('generarSesiones', () => {
  it('genera una sesión por cada día de la semana indicado dentro del periodo (CA2)', () => {
    const s = generarSesiones({ dia: LUNES, hora: '18:00' }, PERIODO, [])
    // Lunes del 7-sep-2026 al 26-jul-2027, ambos incluidos: 47 semanas.
    expect(s[0].fecha).toBe('2026-09-07')
    expect(s.at(-1)?.fecha).toBe('2027-07-26')
    expect(s).toHaveLength(47)
    expect(s.every((x) => x.hora === '18:00')).toBe(true)
  })

  it('no genera sesiones en agosto (agosto libre)', () => {
    const s = generarSesiones({ dia: LUNES, hora: '18:00' }, PERIODO, [])
    expect(s.some((x) => x.fecha.startsWith('2027-08'))).toBe(false)
  })

  it('incluye el día de inicio y el de fin del periodo si coinciden con el día de la clase', () => {
    const s = generarSesiones(
      { dia: 2, hora: '10:00' },
      { inicio: '2026-09-01', fin: '2026-09-15' },
      [],
    )
    expect(s.map((x) => x.fecha)).toEqual(['2026-09-01', '2026-09-08', '2026-09-15'])
  })

  it('las sesiones en festivo se generan canceladas (R7)', () => {
    const s = generarSesiones({ dia: LUNES, hora: '18:00' }, PERIODO, ['2026-12-07'])
    const festivo = s.find((x) => x.fecha === '2026-12-07')
    expect(festivo?.estado).toBe('cancelada')
    expect(s.filter((x) => x.estado === 'cancelada')).toHaveLength(1)
    expect(s.find((x) => x.fecha === '2026-12-14')?.estado).toBe('activa')
  })

  it('un festivo que no cae en día de clase no cambia nada', () => {
    const s = generarSesiones({ dia: LUNES, hora: '18:00' }, PERIODO, ['2026-12-08'])
    expect(s.every((x) => x.estado === 'activa')).toBe(true)
  })

  it('devuelve el instante de inicio en hora de Madrid, con el cambio de horario (R11)', () => {
    const s = generarSesiones({ dia: DOMINGO, hora: '10:00' }, PERIODO, [])
    const inicio = (fecha: string) => s.find((x) => x.fecha === fecha)?.inicio.toISOString()
    // Verano (UTC+2) y tras el cambio de octubre (UTC+1), y tras el de marzo.
    expect(inicio('2026-10-18')).toBe('2026-10-18T08:00:00.000Z')
    expect(inicio('2026-10-25')).toBe('2026-10-25T09:00:00.000Z')
    expect(inicio('2027-03-28')).toBe('2027-03-28T08:00:00.000Z')
    expect(inicio('2027-03-21')).toBe('2027-03-21T09:00:00.000Z')
  })

  it('devuelve las sesiones ordenadas por fecha', () => {
    const s = generarSesiones({ dia: 3, hora: '19:30' }, PERIODO, [])
    const fechas = s.map((x) => x.fecha)
    expect(fechas).toEqual([...fechas].sort())
  })

  it('un periodo vacío o invertido no genera sesiones', () => {
    expect(
      generarSesiones(
        { dia: LUNES, hora: '18:00' },
        { inicio: '2026-09-10', fin: '2026-09-01' },
        [],
      ),
    ).toEqual([])
  })

  it('rechaza un día de la semana fuera de 1-7 o una hora mal formada', () => {
    expect(() => generarSesiones({ dia: 0, hora: '18:00' }, PERIODO, [])).toThrow()
    expect(() => generarSesiones({ dia: 8, hora: '18:00' }, PERIODO, [])).toThrow()
    expect(() => generarSesiones({ dia: LUNES, hora: '6pm' }, PERIODO, [])).toThrow()
  })
})
