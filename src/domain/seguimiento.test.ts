import { describe, expect, it } from 'vitest'
import { seguimientoAusencias, type FilaSeguimiento } from './seguimiento'

const fila = (
  sesionId: string,
  fecha: string,
  estado: 'presente' | 'ausente',
  conAviso = false,
  tipo: 'regular' | 'recuperacion' = 'regular',
): FilaSeguimiento => ({ sesionId, fecha, estado, conAviso, tipo })

describe('seguimientoAusencias (CA6, RN30)', () => {
  it('lista solo las ausencias, en orden cronológico', () => {
    const r = seguimientoAusencias(
      [
        fila('s3', '2026-10-12', 'ausente'),
        fila('s1', '2026-10-01', 'presente'),
        fila('s2', '2026-10-05', 'ausente'),
      ],
      [],
    )
    expect(r.map((a) => a.sesionId)).toEqual(['s2', 's3'])
  })

  it('una ausencia con aviso se marca como tal y genera recuperable (CA6)', () => {
    const [a] = seguimientoAusencias([fila('s1', '2026-10-01', 'ausente', true)], [])
    expect(a).toMatchObject({ conAviso: true, generaRecuperable: true, concedidoPor: null })
  })

  it('una ausencia sin aviso no genera recuperable', () => {
    const [a] = seguimientoAusencias([fila('s1', '2026-10-01', 'ausente')], [])
    expect(a).toMatchObject({ conAviso: false, generaRecuperable: false })
  })

  it('una ausencia sin aviso con concesión genera recuperable y dice quién lo concedió', () => {
    const [a] = seguimientoAusencias(
      [fila('s1', '2026-10-01', 'ausente')],
      [{ sesionId: 's1', cantidad: 1, concedidoPor: 'Dean A' }],
    )
    expect(a).toMatchObject({ generaRecuperable: true, concedidoPor: 'Dean A' })
  })

  it('una concesión deshecha (suma 0) ya no cuenta', () => {
    const [a] = seguimientoAusencias(
      [fila('s1', '2026-10-01', 'ausente')],
      [
        { sesionId: 's1', cantidad: 1, concedidoPor: 'Dean A' },
        { sesionId: 's1', cantidad: -1, concedidoPor: 'Dean A' },
      ],
    )
    expect(a).toMatchObject({ generaRecuperable: false, concedidoPor: null })
  })

  it('la ausencia a una recuperación no genera recuperable', () => {
    const [a] = seguimientoAusencias(
      [fila('s1', '2026-10-01', 'ausente', false, 'recuperacion')],
      [],
    )
    expect(a).toMatchObject({ tipo: 'recuperacion', generaRecuperable: false })
  })

  it('sin ausencias devuelve una lista vacía', () => {
    expect(seguimientoAusencias([fila('s1', '2026-10-01', 'presente')], [])).toEqual([])
  })
})
