import { useState } from 'react'
import { Button } from '@heroui/react'
import { cabeceraReporte, nombreArchivo } from '../../domain/cabecera'
import { generarCsv, type ColumnaCsv, type ValorCsv } from '../../domain/csv'
import { documentoPdf } from '../../domain/pdf'
import {
  plantilla,
  type RolReporte,
  type TipoReporte,
  columnasPermitidas,
} from '../../domain/plantillas'
import { descargarCsv, descargarPdf } from '../../lib/exportar/descargar'

export type DatosReporte = {
  titulo: string
  academia: string
  ambito: string
  periodo: { nombre: string; inicio: string; fin: string }
  desde?: string
  hasta?: string
  filas: Record<string, ValorCsv>[]
}

/**
 * Botones "CSV" y "PDF" (spec 006, R7): el archivo se genera al pulsar, con nombre automático, y no se
 * guarda. Las columnas salen de la plantilla del rol, así el profesor nunca recibe datos personales.
 */
export function BotonesExportar({
  tipo,
  rol,
  columnasElegidas,
  cargar,
}: {
  tipo: TipoReporte
  rol: RolReporte
  columnasElegidas?: string[]
  cargar: () => Promise<DatosReporte>
}) {
  const [ocupado, setOcupado] = useState<'csv' | 'pdf' | null>(null)
  const [error, setError] = useState('')

  async function exportar(formato: 'csv' | 'pdf') {
    setOcupado(formato)
    setError('')
    try {
      const d = await cargar()
      const claves = columnasPermitidas(tipo, rol, columnasElegidas)
      const etiquetas = plantilla(tipo, rol)?.disponibles ?? []
      const columnas: ColumnaCsv[] = claves.map((k) => ({
        clave: k,
        etiqueta: etiquetas.find((c) => c.clave === k)?.etiqueta ?? k,
      }))
      const generado = new Date()
      const cabecera = cabeceraReporte({ ...d, generado })
      const nombre = nombreArchivo({
        tipo,
        ambito: d.ambito,
        desde: d.desde,
        hasta: d.hasta,
        generado,
        extension: formato,
      })
      if (formato === 'csv') {
        descargarCsv(
          nombre,
          generarCsv(columnas, d.filas, {
            cabecera: [
              ['Reporte', d.titulo],
              ['Academia', cabecera.academia],
              ['Ámbito', cabecera.ambito],
              ['Periodo', cabecera.periodo],
              ['Rango de fechas', cabecera.rango],
              ['Generado', cabecera.generadoEn],
            ],
          }),
        )
      } else {
        await descargarPdf(nombre, documentoPdf(d.titulo, cabecera, columnas, d.filas))
      }
    } catch {
      setError('No se pudo generar el archivo. Inténtalo de nuevo.')
    } finally {
      setOcupado(null)
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button variant="outline" isDisabled={ocupado !== null} onPress={() => void exportar('csv')}>
        {ocupado === 'csv' ? 'Generando…' : 'Descargar CSV'}
      </Button>
      <Button variant="outline" isDisabled={ocupado !== null} onPress={() => void exportar('pdf')}>
        {ocupado === 'pdf' ? 'Generando…' : 'Descargar PDF'}
      </Button>
      {error ? (
        <p role="alert" className="text-sm font-semibold text-error">
          {error}
        </p>
      ) : null}
    </div>
  )
}
