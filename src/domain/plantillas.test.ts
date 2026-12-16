import { describe, expect, it } from 'vitest'
import { columnasPermitidas, plantilla, tiposPermitidos, type TipoReporte } from './plantillas'

const PERSONALES = [
  'correo',
  'telefono',
  'nacimiento',
  'tutor_nombre',
  'tutor_contacto',
  'ludosport_plus',
  'federado',
]

describe('tiposPermitidos (R3)', () => {
  it('el profesor solo exporta listas de sesión y asistencia de clase', () => {
    expect(tiposPermitidos('profesor')).toEqual(['lista_sesion', 'asistencia_clase'])
  })

  it('el Dean exporta todo salvo la comparativa entre academias', () => {
    const t = tiposPermitidos('dean')
    expect(t).toContain('listado_alumnos')
    expect(t).toContain('ficha_alumno')
    expect(t).toContain('pruebas_sin_apuntar')
    expect(t).not.toContain('comparativa')
  })

  it('el Rector exporta todos los tipos', () => {
    expect(tiposPermitidos('rector')).toContain('comparativa')
    expect(tiposPermitidos('rector')).toHaveLength(7)
  })
})

describe('plantilla', () => {
  it('el profesor no puede editar columnas (R8)', () => {
    expect(plantilla('lista_sesion', 'profesor')?.editable).toBe(false)
    expect(plantilla('asistencia_clase', 'profesor')?.editable).toBe(false)
  })

  it('un tipo no permitido al rol no tiene plantilla', () => {
    expect(plantilla('listado_alumnos', 'profesor')).toBeNull()
    expect(plantilla('comparativa', 'dean')).toBeNull()
  })

  it('el Dean y el Rector sí pueden editarlas', () => {
    expect(plantilla('listado_alumnos', 'dean')?.editable).toBe(true)
    expect(plantilla('listado_alumnos', 'rector')?.editable).toBe(true)
  })

  it('las columnas por defecto existen entre las disponibles', () => {
    for (const rol of ['profesor', 'dean', 'rector'] as const) {
      for (const tipo of tiposPermitidos(rol)) {
        const p = plantilla(tipo, rol)!
        const claves = p.disponibles.map((c) => c.clave)
        for (const d of p.porDefecto) expect(claves).toContain(d)
      }
    }
  })

  it('ninguna plantilla del profesor incluye datos personales (CA3)', () => {
    for (const tipo of tiposPermitidos('profesor')) {
      const claves = plantilla(tipo, 'profesor')!.disponibles.map((c) => c.clave)
      for (const p of PERSONALES) expect(claves).not.toContain(p)
    }
  })
})

describe('columnasPermitidas (R1, R8, CA3, CA8)', () => {
  it('el profesor recibe siempre la plantilla por defecto', () => {
    const base = plantilla('asistencia_clase', 'profesor')!.porDefecto
    expect(columnasPermitidas('asistencia_clase', 'profesor')).toEqual(base)
  })

  it('el profesor no obtiene una columna personal aunque la fuerce (CA3)', () => {
    const base = plantilla('asistencia_clase', 'profesor')!.porDefecto
    expect(
      columnasPermitidas('asistencia_clase', 'profesor', ['correo', 'telefono', 'nacimiento']),
    ).toEqual(base)
    expect(columnasPermitidas('lista_sesion', 'profesor', ['tutor_nombre'])).not.toContain(
      'tutor_nombre',
    )
  })

  it('un tipo no permitido devuelve una lista vacía', () => {
    expect(columnasPermitidas('listado_alumnos', 'profesor', ['correo'])).toEqual([])
    expect(columnasPermitidas('comparativa', 'dean')).toEqual([])
  })

  it('el Dean solo obtiene las columnas elegidas, en el orden de la plantilla (CA8)', () => {
    expect(columnasPermitidas('listado_alumnos', 'dean', ['federado', 'nombre'])).toEqual([
      'nombre',
      'federado',
    ])
  })

  it('ignora columnas desconocidas y las de otro tipo de reporte', () => {
    expect(columnasPermitidas('listado_alumnos', 'dean', ['nombre', 'inventada', 'saldo'])).toEqual(
      ['nombre'],
    )
  })

  it('sin elección válida vuelve a la plantilla por defecto', () => {
    const base = plantilla('listado_alumnos', 'rector')!.porDefecto
    expect(columnasPermitidas('listado_alumnos', 'rector', [])).toEqual(base)
    expect(columnasPermitidas('listado_alumnos', 'rector', ['inventada'])).toEqual(base)
    expect(columnasPermitidas('listado_alumnos', 'rector')).toEqual(base)
  })

  it('el listado por defecto muestra Ludosport+ y federado (CA7)', () => {
    const base = columnasPermitidas('listado_alumnos', 'dean')
    expect(base).toContain('ludosport_plus')
    expect(base).toContain('federado')
  })

  it('cada tipo de reporte tiene al menos una columna', () => {
    const tipos: TipoReporte[] = tiposPermitidos('rector')
    for (const t of tipos) expect(columnasPermitidas(t, 'rector').length).toBeGreaterThan(0)
  })
})
