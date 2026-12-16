import { Etiqueta, Fila, Tabla } from '../../ui/Tabla'
import type { Ausencia } from '../../domain/seguimiento'

const fecha = (f: string) => f.split('-').reverse().join('/')

/** Seguimiento de ausencias: sin alertas, solo el registro (RN11). */
export function ListaAusencias({ ausencias }: { ausencias: Ausencia[] }) {
  if (ausencias.length === 0)
    return <p className="text-tinta-suave">No hay ausencias en este periodo.</p>
  return (
    <Tabla
      columnas={['Fecha', 'Aviso', 'Recuperable']}
      rejilla="sm:grid-cols-[1fr_8rem_minmax(0,2fr)]"
    >
      {ausencias.map((a) => (
        <Fila key={a.sesionId}>
          <span className="font-bold">
            {fecha(a.fecha)}
            {a.tipo === 'recuperacion' ? (
              <span className="font-normal text-tinta-suave"> · recuperación</span>
            ) : null}
          </span>
          <Etiqueta tono={a.conAviso ? 'ambar' : 'rojo'}>
            {a.conAviso ? 'Con aviso' : 'Sin aviso'}
          </Etiqueta>
          <span className="text-sm font-semibold text-profesor">
            {a.generaRecuperable
              ? `da recuperable${a.concedidoPor ? ` (concedido por ${a.concedidoPor})` : ''}`
              : ''}
          </span>
        </Fila>
      ))}
    </Tabla>
  )
}
