import { Button } from '@heroui/react'
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { diasDeSemana, lunesDe } from '../../domain/calendario'
import type { Forma } from '../../domain/formas'
import { supabase } from '../../lib/supabase/cliente'
import { hoyMadrid } from '../../lib/supabase/rpc'
import {
  CalendarioSemanal,
  type EventoCalendario,
  type FestivoCalendario,
} from '../../ui/CalendarioSemanal'

export type ClaseCalendario = {
  id: string
  nombre: string
  dia: number
  hora: string
  forma: Forma | null
  activa: boolean
}

/** Horario de la academia en calendario semanal (spec 011, R1, R5–R8). Pulsar una clase ofrece editarla o ver sus sesiones. */
export function CalendarioClases({
  academiaId,
  clases,
  onEditar,
}: {
  academiaId: string
  clases: ClaseCalendario[]
  onEditar: (id: string) => void
}) {
  const [lunes, setLunes] = useState(() => lunesDe(hoyMadrid()))
  const [festivos, setFestivos] = useState<FestivoCalendario[]>([])
  const [elegida, setElegida] = useState<string | null>(null)
  const dias = useMemo(() => diasDeSemana(lunes), [lunes])

  useEffect(() => {
    if (!academiaId) return
    void supabase
      .from('festivos')
      .select('fecha, nombre')
      .eq('academia_id', academiaId)
      .gte('fecha', dias[0])
      .lte('fecha', dias[6])
      .then(({ data }) => setFestivos(data ?? []))
  }, [academiaId, dias])

  const eventos: EventoCalendario[] = useMemo(
    () =>
      clases
        .filter((c) => c.activa)
        .map((c) => {
          const fecha = dias[c.dia - 1]
          return {
            id: c.id,
            fecha,
            hora: c.hora.slice(0, 5),
            titulo: c.nombre,
            forma: c.forma,
            estado: festivos.some((f) => f.fecha === fecha)
              ? ('festivo' as const)
              : ('normal' as const),
          }
        }),
    [clases, dias, festivos],
  )

  const clase = clases.find((c) => c.id === elegida)
  return (
    <div className="flex flex-col gap-4">
      <CalendarioSemanal
        lunes={lunes}
        onSemana={setLunes}
        eventos={eventos}
        festivos={festivos}
        onElegir={setElegida}
      />
      {clases.filter((c) => c.activa).length === 0 ? (
        <p className="text-tinta-suave">Esta academia aún no tiene clases.</p>
      ) : null}
      {clase ? (
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-linea bg-superficie p-4">
          <p className="mr-auto font-bold">
            {clase.nombre}{' '}
            <span className="font-normal text-tinta-suave">· {clase.hora.slice(0, 5)}</span>
          </p>
          <Button size="sm" variant="secondary" onPress={() => onEditar(clase.id)}>
            Editar
          </Button>
          <Link
            to={`/clases/${clase.id}`}
            className="inline-flex min-h-9 items-center rounded-full bg-default px-4 text-sm font-bold text-acento hover:underline"
          >
            Sesiones
          </Link>
        </div>
      ) : null}
    </div>
  )
}
