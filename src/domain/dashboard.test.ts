import { describe, expect, it } from 'vitest'
import { resumenAlumno, type FilaAsistencia } from './dashboard'

const periodo = { inicio: '2026-09-01', fin: '2027-08-31' }
const reg = (
  fecha: string,
  estado: 'presente' | 'ausente',
  conAviso = false,
  claseId = 'lunes',
): FilaAsistencia => ({ fecha, claseId, tipo: 'regular', estado, conAviso })
const rec = (fecha: string, estado: 'presente' | 'ausente', conAviso = false): FilaAsistencia => ({
  fecha,
  claseId: 'otra',
  tipo: 'recuperacion',
  estado,
  conAviso,
})
const lunes = { claseId: 'lunes', desde: '2026-09-07' }

describe('resumenAlumno', () => {
  it('(a) porcentaje: asistidas entre suscritas; las ausencias restan (spec 004 R1)', () => {
    const r = resumenAlumno({
      periodo,
      matriculas: [lunes],
      asistencias: [
        reg('2026-09-07', 'presente'),
        reg('2026-09-14', 'ausente'),
        reg('2026-09-21', 'presente'),
      ],
      movimientos: [],
      periodoId: 'p1',
    })
    expect(r.suscritas).toBe(3)
    expect(r.asistidas).toBe(2)
    expect(r.porcentaje).toBeCloseTo(66.67, 1)
  })

  it('sin sesiones contables el porcentaje es null ("sin datos", spec 004 CA5)', () => {
    const r = resumenAlumno({
      periodo,
      matriculas: [lunes],
      asistencias: [],
      movimientos: [],
      periodoId: 'p1',
    })
    expect(r.porcentaje).toBeNull()
    expect(r.suscritas).toBe(0)
  })

  it('(b) cuenta ausencias con aviso y sin aviso', () => {
    const r = resumenAlumno({
      periodo,
      matriculas: [lunes],
      asistencias: [
        reg('2026-09-07', 'ausente', true),
        reg('2026-09-14', 'ausente'),
        reg('2026-09-21', 'ausente', true),
      ],
      movimientos: [],
      periodoId: 'p1',
    })
    expect(r.ausenciasConAviso).toBe(2)
    expect(r.ausenciasSinAviso).toBe(1)
  })

  it('(c) recuperables generados, usados, saldo y recuperaciones realizadas (CA2)', () => {
    const r = resumenAlumno({
      periodo,
      matriculas: [lunes],
      asistencias: [reg('2026-09-07', 'ausente', true), rec('2026-09-12', 'presente')],
      movimientos: [
        { tipo: 'generado', cantidad: 1, periodo: 'p1' },
        { tipo: 'usado', cantidad: 1, periodo: 'p1' },
      ],
      periodoId: 'p1',
    })
    expect(r.generados).toBe(1)
    expect(r.usados).toBe(1)
    expect(r.saldo).toBe(0)
    expect(r.recuperacionesRealizadas).toBe(1)
    expect(r.saldoNegativo).toBe(false)
  })

  it('las recuperaciones no suman al porcentaje y las concedidas cuentan como generadas', () => {
    const r = resumenAlumno({
      periodo,
      matriculas: [lunes],
      asistencias: [reg('2026-09-07', 'presente'), rec('2026-09-12', 'presente')],
      movimientos: [{ tipo: 'concedido', cantidad: 1, periodo: 'p1' }],
      periodoId: 'p1',
    })
    expect(r.suscritas).toBe(1)
    expect(r.porcentaje).toBe(100)
    expect(r.generados).toBe(1)
  })

  it('marca el saldo negativo (R8)', () => {
    const r = resumenAlumno({
      periodo,
      matriculas: [],
      asistencias: [],
      movimientos: [{ tipo: 'usado', cantidad: 1, periodo: 'p1' }],
      periodoId: 'p1',
    })
    expect(r.saldo).toBe(-1)
    expect(r.saldoNegativo).toBe(true)
  })

  it('cambio de suscripción a mitad de periodo: solo cuentan las clases matriculadas en cada semana (CA7)', () => {
    const r = resumenAlumno({
      periodo,
      matriculas: [
        { claseId: 'lunes', desde: '2026-09-07', hasta: '2026-10-05' },
        { claseId: 'viernes', desde: '2026-10-05' },
      ],
      asistencias: [
        reg('2026-09-28', 'presente', false, 'lunes'),
        reg('2026-10-05', 'presente', false, 'lunes'), // semana en la que ya no cuenta
        reg('2026-10-09', 'ausente', false, 'viernes'),
      ],
      movimientos: [],
      periodoId: 'p1',
    })
    expect(r.suscritas).toBe(2)
    expect(r.asistidas).toBe(1)
  })

  it('(d) desglose mensual con suscritas, asistidas y recuperaciones por mes', () => {
    const r = resumenAlumno({
      periodo,
      matriculas: [lunes],
      asistencias: [
        reg('2026-09-07', 'presente'),
        reg('2026-09-14', 'ausente'),
        reg('2026-10-05', 'presente'),
        rec('2026-10-10', 'presente'),
      ],
      movimientos: [],
      periodoId: 'p1',
    })
    const sep = r.meses.find((m) => m.mes === '2026-09')
    const oct = r.meses.find((m) => m.mes === '2026-10')
    expect(sep).toMatchObject({ suscritas: 2, asistidas: 1, recuperaciones: 0 })
    expect(oct).toMatchObject({ suscritas: 1, asistidas: 1, recuperaciones: 1 })
  })

  it('el desglose cubre los meses del periodo salvo agosto, que es libre', () => {
    const r = resumenAlumno({
      periodo,
      matriculas: [],
      asistencias: [],
      movimientos: [],
      periodoId: 'p1',
    })
    expect(r.meses.map((m) => m.mes)).toEqual([
      '2026-09',
      '2026-10',
      '2026-11',
      '2026-12',
      '2027-01',
      '2027-02',
      '2027-03',
      '2027-04',
      '2027-05',
      '2027-06',
      '2027-07',
    ])
  })
})
