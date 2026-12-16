import type { Ausencia } from '../../domain/seguimiento'

const fecha = (f: string) => f.split('-').reverse().join('/')

/** Seguimiento de ausencias: sin alertas, solo el registro (RN11). */
export function ListaAusencias({ ausencias }: { ausencias: Ausencia[] }) {
  if (ausencias.length === 0)
    return <p className="text-tinta-suave">No hay ausencias en este periodo.</p>
  return (
    <ul className="flex flex-col divide-y divide-linea rounded-xl border border-linea bg-white">
      {ausencias.map((a) => (
        <li
          key={a.sesionId}
          className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5"
        >
          <span>
            {fecha(a.fecha)}
            {a.tipo === 'recuperacion' ? (
              <span className="text-tinta-suave"> · recuperación</span>
            ) : null}
          </span>
          <span className="text-sm font-semibold">
            {a.conAviso ? 'Con aviso' : 'Sin aviso'}
            {a.generaRecuperable ? (
              <span className="text-profesor">
                {' '}
                · da recuperable{a.concedidoPor ? ` (concedido por ${a.concedidoPor})` : ''}
              </span>
            ) : null}
          </span>
        </li>
      ))}
    </ul>
  )
}
