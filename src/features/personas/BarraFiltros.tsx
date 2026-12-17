import type { FiltroPersonas } from '../../domain/personas'

const ESTADOS = [
  { valor: '', texto: 'Todos los estados' },
  { valor: 'activo', texto: 'Activas' },
  { valor: 'desactivado', texto: 'Desactivadas' },
]

/** Buscador por nombre y filtros por estado y, si se pasan academias, por academia (spec 010, R11). */
export function BarraFiltros({
  filtro,
  onCambio,
  academias,
}: {
  filtro: FiltroPersonas
  onCambio: (f: FiltroPersonas) => void
  academias?: { id: string; nombre: string }[]
}) {
  return (
    <div className="flex flex-wrap items-end gap-3">
      <label className="flex min-w-48 flex-1 flex-col gap-1.5 text-sm font-semibold">
        Buscar por nombre
        <input
          type="search"
          className="campo"
          placeholder="Nombre"
          value={filtro.texto ?? ''}
          onChange={(e) => onCambio({ ...filtro, texto: e.target.value })}
        />
      </label>
      <label className="flex flex-col gap-1.5 text-sm font-semibold">
        Estado
        <select
          className="campo"
          value={filtro.estado ?? ''}
          onChange={(e) => onCambio({ ...filtro, estado: e.target.value })}
        >
          {ESTADOS.map((e) => (
            <option key={e.valor} value={e.valor}>
              {e.texto}
            </option>
          ))}
        </select>
      </label>
      {academias && academias.length > 0 ? (
        <label className="flex flex-col gap-1.5 text-sm font-semibold">
          Academia
          <select
            className="campo"
            value={filtro.academiaId ?? ''}
            onChange={(e) => onCambio({ ...filtro, academiaId: e.target.value })}
          >
            <option value="">Todas las academias</option>
            {academias.map((a) => (
              <option key={a.id} value={a.id}>
                {a.nombre}
              </option>
            ))}
          </select>
        </label>
      ) : null}
    </div>
  )
}
