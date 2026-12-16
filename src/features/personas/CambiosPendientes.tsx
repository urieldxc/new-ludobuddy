import { useCallback, useEffect, useState } from 'react'
import { Button } from '@heroui/react'
import { diferencias } from '../../domain/cambiosDatos'
import type { Rol } from '../../lib/auth/contexto'
import { supabase } from '../../lib/supabase/cliente'
import { Avatar } from '../../ui/Avatar'
import { Diferencias } from '../../ui/Diferencias'
import { ROL_ETIQUETA } from '../../ui/roles'
import { Fila, Tabla } from '../../ui/Tabla'

type Datos = { nombre: string; telefono: string; nacimiento: string }
type Persona = Datos & { id: string; rol: Rol }
type Pendiente = { id: string; persona: Persona; propuesto: Datos }

function textoError(mensaje: string): string {
  if (/MENOR_SIN_TUTOR/.test(mensaje))
    return 'No se puede aprobar: el alumno pasaría a ser menor y no tiene tutor registrado.'
  if (/CUENTA_NO_ACTIVA/.test(mensaje)) return 'No se puede aprobar: la cuenta no está activa.'
  if (/CAMBIO_RESUELTO/.test(mensaje)) return 'Esa solicitud ya no está pendiente.'
  return 'No se pudo completar la acción.'
}

/** Solicitudes de cambio de datos que puede resolver el Dean o el Rector (las filtra el servidor). */
export function CambiosPendientes({ yoId, onResuelto }: { yoId: string; onResuelto: () => void }) {
  const [pendientes, setPendientes] = useState<Pendiente[] | null>(null)
  const [error, setError] = useState('')

  const cargar = useCallback(async () => {
    const s = await supabase
      .from('solicitudes_cambio')
      .select('id, perfil_id, nombre, telefono, nacimiento')
      .eq('estado', 'pendiente')
      .neq('perfil_id', yoId)
      .order('creada_en')
    const solicitudes = s.data ?? []
    const p = solicitudes.length
      ? await supabase
          .from('perfiles')
          .select('id, rol, nombre, telefono, nacimiento')
          .in(
            'id',
            solicitudes.map((x) => x.perfil_id),
          )
      : { data: [] as Persona[], error: null }
    if (s.error || p.error) {
      setError('No se pudieron cargar los cambios pendientes.')
      return
    }
    setPendientes(
      solicitudes.flatMap((x) => {
        const persona = (p.data ?? []).find((y) => y.id === x.perfil_id)
        return persona ? [{ id: x.id, persona, propuesto: x }] : []
      }),
    )
  }, [yoId])
  useEffect(() => {
    void cargar()
  }, [cargar])

  async function resolver(accion: PromiseLike<{ error: { message: string } | null }>) {
    setError('')
    const { error: fallo } = await accion
    if (fallo) setError(textoError(fallo.message))
    await cargar()
    onResuelto()
  }

  return (
    <div className="flex flex-col gap-3">
      <h2 className="text-xl font-bold">Cambios de datos pendientes</h2>
      {error ? (
        <p role="alert" className="font-semibold text-error">
          {error}
        </p>
      ) : null}
      {pendientes && pendientes.length === 0 ? (
        <p className="text-tinta-suave">No hay cambios pendientes.</p>
      ) : null}
      {pendientes && pendientes.length > 0 ? (
        <Tabla
          columnas={['Persona', 'Cambio', '']}
          rejilla="sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)_14rem]"
        >
          {pendientes.map((s) => (
            <Solicitud
              key={s.id}
              s={s}
              onAprobar={() => resolver(supabase.rpc('aprobar_cambio', { p_id: s.id }))}
              onRechazar={(motivo) =>
                resolver(supabase.rpc('rechazar_cambio', { p_id: s.id, p_motivo: motivo }))
              }
            />
          ))}
        </Tabla>
      ) : null}
    </div>
  )
}

function Solicitud({
  s,
  onAprobar,
  onRechazar,
}: {
  s: Pendiente
  onAprobar: () => void
  onRechazar: (motivo: string) => void
}) {
  const [rechazando, setRechazando] = useState(false)
  const [motivo, setMotivo] = useState('')
  return (
    <Fila>
      <div className="flex min-w-0 items-center gap-3">
        <Avatar nombre={s.persona.nombre} rol={s.persona.rol} className="size-9" />
        <div className="min-w-0">
          <p className="truncate font-bold">{s.persona.nombre}</p>
          <p className="text-sm text-tinta-suave">{ROL_ETIQUETA[s.persona.rol]}</p>
        </div>
      </div>
      <Diferencias cambios={diferencias(s.persona, s.propuesto)} />
      {rechazando ? (
        <div className="flex w-full flex-col gap-2">
          <label htmlFor={`motivo-${s.id}`} className="text-sm font-semibold">
            Motivo (opcional)
          </label>
          <input
            id={`motivo-${s.id}`}
            className="campo"
            value={motivo}
            onChange={(e) => setMotivo(e.target.value)}
          />
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="danger" onPress={() => onRechazar(motivo)}>
              Rechazar cambio
            </Button>
            <Button size="sm" variant="ghost" onPress={() => setRechazando(false)}>
              Cancelar
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex gap-2 sm:justify-self-end">
          <Button size="sm" variant="primary" onPress={onAprobar}>
            Aprobar
          </Button>
          <Button size="sm" variant="outline" onPress={() => setRechazando(true)}>
            Rechazar
          </Button>
        </div>
      )}
    </Fila>
  )
}
