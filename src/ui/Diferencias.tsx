import { mostrarValor, type Diferencia } from '../domain/cambiosDatos'

/** Cada dato que cambia: el actual tachado y el propuesto (spec 008, R4). */
export function Diferencias({ cambios }: { cambios: Diferencia[] }) {
  return (
    <dl className="flex flex-col gap-1.5 text-sm">
      {cambios.map((d) => (
        <div key={d.campo} className="flex flex-wrap items-baseline gap-x-2">
          <dt className="font-semibold">{d.etiqueta}:</dt>
          <dd className="text-tinta-suave line-through">{mostrarValor(d.campo, d.antes)}</dd>
          <dd className="font-bold">{mostrarValor(d.campo, d.despues)}</dd>
        </div>
      ))}
    </dl>
  )
}
