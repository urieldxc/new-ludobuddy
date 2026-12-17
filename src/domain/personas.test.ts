import { describe, expect, it } from 'vitest'
import { filtrarPersonas, normalizarTexto } from './personas'

const P = (nombre: string, estado = 'activo', academia_id: string | null = 'a1') => ({
  nombre,
  estado,
  academia_id,
})
const LISTA = [
  P('Daniel Gil Herrera'),
  P('Paula Romero Vidal'),
  P('Marta Gil Prieto', 'desactivado'),
  P('Adrián Serrano Molina', 'activo', 'a2'),
  P('Sofía Ramos Iglesias', 'pendiente', 'a2'),
]
const nombres = (r: { nombre: string }[]) => r.map((x) => x.nombre)

describe('normalizarTexto', () => {
  it('pasa a minúsculas, quita tildes y recorta', () => {
    expect(normalizarTexto('  ADRIÁN  Sofía ')).toBe('adrian sofia')
  })
})

describe('filtrarPersonas (spec 010, R11)', () => {
  it('sin filtro devuelve todo en el mismo orden', () => {
    expect(filtrarPersonas(LISTA, {})).toEqual(LISTA)
    expect(filtrarPersonas(LISTA, { texto: '   ', estado: '', academiaId: '' })).toEqual(LISTA)
  })

  it('busca por nombre sin distinguir mayúsculas ni tildes', () => {
    expect(nombres(filtrarPersonas(LISTA, { texto: 'adrian' }))).toEqual(['Adrián Serrano Molina'])
    expect(nombres(filtrarPersonas(LISTA, { texto: 'SOFIA' }))).toEqual(['Sofía Ramos Iglesias'])
  })

  it('cada palabra escrita tiene que aparecer, en cualquier orden', () => {
    expect(nombres(filtrarPersonas(LISTA, { texto: 'herrera gil' }))).toEqual([
      'Daniel Gil Herrera',
    ])
    expect(filtrarPersonas(LISTA, { texto: 'gil serrano' })).toEqual([])
  })

  it('filtra por estado', () => {
    expect(nombres(filtrarPersonas(LISTA, { estado: 'desactivado' }))).toEqual(['Marta Gil Prieto'])
  })

  it('filtra por academia', () => {
    expect(nombres(filtrarPersonas(LISTA, { academiaId: 'a2' }))).toEqual([
      'Adrián Serrano Molina',
      'Sofía Ramos Iglesias',
    ])
  })

  it('combina los filtros: "gil" entre las activas (CA12)', () => {
    expect(nombres(filtrarPersonas(LISTA, { texto: 'gil', estado: 'activo' }))).toEqual([
      'Daniel Gil Herrera',
    ])
  })

  it('no modifica la lista de entrada', () => {
    const copia = [...LISTA]
    filtrarPersonas(LISTA, { texto: 'gil' })
    expect(LISTA).toEqual(copia)
  })
})
