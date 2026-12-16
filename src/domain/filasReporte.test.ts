import { describe, expect, it } from 'vitest'
import {
  filasAsistenciaClase,
  filasComparativa,
  filasDashboard,
  filasFicha,
  filasListaSesion,
  filasListadoAlumnos,
  filasPruebasSinApuntar,
} from './filasReporte'
import type { ResumenAlumno } from './dashboard'

const resumen: ResumenAlumno = {
  suscritas: 3,
  asistidas: 2,
  porcentaje: 66.666,
  ausenciasConAviso: 1,
  ausenciasSinAviso: 0,
  generados: 1,
  usados: 0,
  saldo: 1,
  saldoNegativo: false,
  recuperacionesRealizadas: 1,
  meses: [],
}

describe('filasListaSesion (CA1, R2)', () => {
  it('alumnos con su estado y aviso, recuperaciones e invitados marcados como tales', () => {
    const f = filasListaSesion([
      { clase: 'alumno', nombre: 'Ana', tipo: 'regular', estado: 'presente', conAviso: false },
      { clase: 'alumno', nombre: 'Bea', tipo: 'regular', estado: 'ausente', conAviso: true },
      { clase: 'alumno', nombre: 'Cris', tipo: 'regular', estado: 'ausente', conAviso: false },
      {
        clase: 'alumno',
        nombre: 'Dani',
        tipo: 'recuperacion',
        estado: 'presente',
        conAviso: false,
      },
      { clase: 'invitado', nombre: 'Eli', asistio: true },
      { clase: 'invitado', nombre: 'Fran', asistio: false },
    ])
    expect(f).toEqual([
      { nombre: 'Ana', tipo: 'Alumno', estado: 'Presente', aviso: '' },
      { nombre: 'Bea', tipo: 'Alumno', estado: 'Ausente', aviso: 'Con aviso' },
      { nombre: 'Cris', tipo: 'Alumno', estado: 'Ausente', aviso: 'Sin aviso' },
      { nombre: 'Dani', tipo: 'Recuperación', estado: 'Presente', aviso: '' },
      { nombre: 'Eli', tipo: 'Invitado', estado: 'Presente', aviso: '' },
      { nombre: 'Fran', tipo: 'Invitado', estado: 'Ausente', aviso: '' },
    ])
  })
})

describe('filasAsistenciaClase', () => {
  it('ordena por fecha y nombre y marca invitados y recuperaciones', () => {
    const f = filasAsistenciaClase([
      { fecha: '2026-10-12', nombre: 'Bea', tipo: 'regular', estado: 'presente', conAviso: false },
      { fecha: '2026-10-05', nombre: 'Bea', tipo: 'regular', estado: 'ausente', conAviso: true },
      { fecha: '2026-10-05', nombre: 'Ana', tipo: 'invitado', estado: 'presente', conAviso: false },
    ])
    expect(f.map((x) => [x.fecha, x.nombre, x.tipo])).toEqual([
      ['05/10/2026', 'Ana', 'Invitado'],
      ['05/10/2026', 'Bea', 'Alumno'],
      ['12/10/2026', 'Bea', 'Alumno'],
    ])
    expect(f[1]).toMatchObject({ estado: 'Ausente', aviso: 'Con aviso' })
  })
})

describe('filasDashboard y filasFicha', () => {
  it('el dashboard lleva los datos agregados, sin datos personales (CA6)', () => {
    const [f] = filasDashboard([{ nombre: 'Ana', resumen }])
    expect(f).toMatchObject({
      nombre: 'Ana',
      suscritas: 3,
      asistidas: 2,
      porcentaje: 66.7,
      ausencias_con_aviso: 1,
      ausencias_sin_aviso: 0,
      recuperaciones: 1,
      saldo: 1,
    })
    expect(Object.keys(f)).not.toContain('correo')
  })

  it('sin datos el porcentaje queda vacío, no 0 (spec 004 CA5)', () => {
    const [f] = filasDashboard([
      { nombre: 'Ana', resumen: { ...resumen, porcentaje: null, suscritas: 0 } },
    ])
    expect(f.porcentaje).toBeNull()
  })

  it('la ficha suma los datos personales del alumno', () => {
    const f = filasFicha(
      {
        nombre: 'Ana',
        correo: 'ana@x.es',
        telefono: '600',
        nacimiento: '2010-05-01',
        tutor: { nombre: 'Marta', contacto: '611' },
        ludosportPlus: true,
        federado: false,
      },
      resumen,
    )
    expect(f).toMatchObject({
      nombre: 'Ana',
      correo: 'ana@x.es',
      nacimiento: '01/05/2010',
      tutor_nombre: 'Marta',
      tutor_contacto: '611',
      ludosport_plus: true,
      federado: false,
      porcentaje: 66.7,
    })
  })
})

describe('filasListadoAlumnos (CA7)', () => {
  it('cada fila muestra Ludosport+ y federado del periodo, y un alumno sin ficha de periodo sale como No', () => {
    const f = filasListadoAlumnos([
      {
        nombre: 'Ana',
        correo: 'a@x.es',
        telefono: '1',
        nacimiento: '2000-01-02',
        tutor: null,
        ludosportPlus: true,
        federado: true,
      },
      {
        nombre: 'Bea',
        correo: 'b@x.es',
        telefono: '2',
        nacimiento: '2000-01-03',
        tutor: null,
        ludosportPlus: null,
        federado: null,
      },
    ])
    expect(f[0]).toMatchObject({ ludosport_plus: true, federado: true, tutor_nombre: null })
    expect(f[1]).toMatchObject({ ludosport_plus: false, federado: false })
  })
})

describe('filasComparativa (R9)', () => {
  it('una fila por academia con alumnos, asistencia media, ausencias y recuperables pendientes', () => {
    const [f] = filasComparativa([
      {
        nombre: 'Fuego',
        alumnos: 3,
        conDatos: 2,
        porcentajeMedio: 50.04,
        ausenciasConAviso: 2,
        ausenciasSinAviso: 1,
        saldoTotal: 1,
        recuperablesPendientes: 2,
      },
    ])
    expect(f).toEqual({
      academia: 'Fuego',
      alumnos: 3,
      asistencia_media: 50,
      ausencias_con_aviso: 2,
      ausencias_sin_aviso: 1,
      recuperables_pendientes: 2,
    })
  })

  it('una academia sin datos tiene la asistencia media vacía', () => {
    const [f] = filasComparativa([
      {
        nombre: 'Trueno',
        alumnos: 0,
        conDatos: 0,
        porcentajeMedio: null,
        ausenciasConAviso: 0,
        ausenciasSinAviso: 0,
        saldoTotal: 0,
        recuperablesPendientes: 0,
      },
    ])
    expect(f.asistencia_media).toBeNull()
  })
})

describe('filasPruebasSinApuntar (R10)', () => {
  it('lista los invitados con su día y si asistieron', () => {
    const [a, b] = filasPruebasSinApuntar([
      { nombre: 'Eli', correo: 'e@x.es', telefono: '9', dia: '2026-12-23', asistio: true },
      { nombre: 'Fran', correo: 'f@x.es', telefono: '8', dia: '2026-12-24', asistio: null },
    ])
    expect(a).toMatchObject({ dia: '23/12/2026', asistio: true })
    expect(b.asistio).toBeNull()
  })
})
