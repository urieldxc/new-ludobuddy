import type { AsistenciaForma } from '../../domain/formas'
import { InsigniaForma } from '../../ui/InsigniaForma'
import { Fila, Tabla } from '../../ui/Tabla'

/** Asistencia de cada forma respecto a los alumnos apuntados (spec 009, R13 y R14). */
export function AsistenciaPorForma({ datos }: { datos: AsistenciaForma[] }) {
  return (
    <div className="flex flex-col gap-2">
      <h2 className="text-xl font-bold">Asistencia por forma</h2>
      {datos.length === 0 ? (
        <p className="text-tinta-suave">
          Aún no hay ninguna clase con forma y alumnos que la cursen.
        </p>
      ) : (
        <Tabla
          columnas={['Forma', 'Asistencia', 'Apuntados']}
          rejilla="sm:grid-cols-[6rem_minmax(0,2fr)_minmax(0,1fr)]"
        >
          {datos.map((d) => (
            <Fila key={d.forma}>
              <InsigniaForma forma={d.forma} />
              <span className="flex items-center gap-3 text-sm">
                <span aria-hidden="true" className="hidden h-2 w-28 rounded-full bg-papel sm:block">
                  <span
                    className="block h-full rounded-full bg-profesor"
                    style={{ width: `${d.porcentaje ?? 0}%` }}
                  />
                </span>
                <span>
                  {d.porcentaje === null
                    ? 'Sin datos'
                    : `${Math.round(d.porcentaje)} % de asistencia`}
                </span>
              </span>
              <span className="text-sm text-tinta-suave">
                {d.apuntados === 1 ? '1 apuntado' : `${d.apuntados} apuntados`}
              </span>
            </Fila>
          ))}
        </Tabla>
      )}
    </div>
  )
}
