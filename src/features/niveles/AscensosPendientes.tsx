import { useState } from 'react'
import { Button } from '@heroui/react'
import { supabase } from '../../lib/supabase/cliente'
import { Fila, Tabla } from '../../ui/Tabla'
import { useAscensos, type Ascenso } from './ascensos'
import { Propuesto, Resueltas } from './TextoAscenso'

/** Ascensos propuestos por los profesores que el Dean o el Rector aprueban o rechazan (spec 009). */
export function AscensosPendientes({ onCambio }: { onCambio?: () => void }) {
  const { ascensos, error, ejecutar } = useAscensos(onCambio)
  const pendientes = (ascensos ?? []).filter((a) => a.estado === 'pendiente')
  const resueltas = (ascensos ?? []).filter((a) => a.estado !== 'pendiente').slice(0, 10)

  return (
    <div className="flex flex-col gap-3">
      <h2 className="text-xl font-bold">Ascensos pendientes</h2>
      {error ? (
        <p role="alert" className="font-semibold text-error">
          {error}
        </p>
      ) : null}
      {ascensos && pendientes.length === 0 ? (
        <p className="text-tinta-suave">No hay ascensos pendientes.</p>
      ) : null}
      {pendientes.length > 0 ? (
        <Tabla
          columnas={['Alumno', 'Examen aprobado', 'Propuesto por', '']}
          rejilla="sm:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,1fr)_14rem]"
        >
          {pendientes.map((a) => (
            <Pendiente
              key={a.id}
              a={a}
              onAprobar={() => ejecutar(supabase.rpc('aprobar_ascenso', { p_id: a.id }))}
              onRechazar={(motivo) =>
                ejecutar(supabase.rpc('rechazar_ascenso', { p_id: a.id, p_motivo: motivo }))
              }
            />
          ))}
        </Tabla>
      ) : null}
      <Resueltas ascensos={resueltas} />
    </div>
  )
}

function Pendiente({
  a,
  onAprobar,
  onRechazar,
}: {
  a: Ascenso
  onAprobar: () => void
  onRechazar: (motivo: string) => void
}) {
  const [rechazando, setRechazando] = useState(false)
  const [motivo, setMotivo] = useState('')
  return (
    <Fila>
      <span className="truncate font-bold">{a.alumno_nombre}</span>
      <Propuesto a={a} />
      <span className="truncate text-sm text-tinta-suave">{a.propuesto_nombre}</span>
      <div className="flex flex-col gap-2 sm:justify-self-end">
        {rechazando ? (
          <>
            <label className="flex flex-col gap-1 text-sm font-semibold">
              Motivo (opcional)
              <input className="campo" value={motivo} onChange={(e) => setMotivo(e.target.value)} />
            </label>
            <div className="flex gap-2">
              <Button size="sm" variant="danger" onPress={() => onRechazar(motivo)}>
                Confirmar rechazo
              </Button>
              <Button size="sm" variant="ghost" onPress={() => setRechazando(false)}>
                Volver
              </Button>
            </div>
          </>
        ) : (
          <div className="flex gap-2">
            <Button size="sm" variant="primary" onPress={onAprobar}>
              Aprobar
            </Button>
            <Button size="sm" variant="outline" onPress={() => setRechazando(true)}>
              Rechazar
            </Button>
          </div>
        )}
      </div>
    </Fila>
  )
}
