import { Fila, Tabla } from '../../ui/Tabla'
import { useCallback, useEffect, useState } from 'react'
import { Button } from '@heroui/react'
import { supabase } from '../../lib/supabase/cliente'
import { DIAS, NULO } from '../../lib/supabase/rpc'
import { instanteMadrid } from '../../lib/tiempo/tiempo'
import { puedeApuntarse, type MotivoNoApuntarse } from '../../domain/apuntarse'
import { useAuth } from '../../lib/auth/contexto'

type Sesion = {
  sesion_id: string
  fecha: string
  hora: string
  clase: string
  academia: string
  ciudad: string
  apuntada: boolean
}
type Movimiento = {
  id: string
  tipo: string
  cantidad: number
  motivo: string | null
  creado_en: string
}

const MOTIVOS: Record<MotivoNoApuntarse, string> = {
  sin_saldo: 'Sin recuperables libres',
  tarde: 'Falta menos de 2 horas',
  cancelada: 'Cancelada',
  es_su_clase: 'Es una de tus clases',
  ya_apuntada: 'Ya estás apuntado',
}

const ETIQUETA: Record<string, string> = {
  generado: 'Falta con aviso',
  concedido: 'Concedido por tu Dean',
  devuelto: 'Devuelto',
  usado: 'Recuperación realizada',
  perdido: 'Perdido por no asistir',
  ajuste: 'Ajuste de tu Dean',
}

const diaDe = (f: string) => DIAS[(new Date(`${f}T00:00:00Z`).getUTCDay() + 6) % 7]

function textoError(msg: string) {
  if (/SIN_SALDO/.test(msg)) return 'No te quedan recuperables libres.'
  if (/APUNTARSE_TARDE/.test(msg)) return 'Falta menos de 2 horas: ya no puedes cambiarlo.'
  if (/YA_APUNTADO/.test(msg)) return 'Ya estás apuntado a esta sesión.'
  return 'No se pudo guardar. Inténtalo de nuevo.'
}

export function RecuperarClases() {
  const { sesion: auth } = useAuth()
  const [saldo, setSaldo] = useState<number | null>(null)
  const [sesiones, setSesiones] = useState<Sesion[]>([])
  const [movimientos, setMovimientos] = useState<Movimiento[]>([])
  const [error, setError] = useState('')
  const [cargando, setCargando] = useState(true)

  const cargar = useCallback(async () => {
    if (!auth) return
    const s = await supabase.rpc('saldo_alumno', { p_alumno: auth.user.id, p_periodo: NULO })
    setSaldo(s.data ?? 0)
    const r = await supabase.rpc('sesiones_recuperables')
    setSesiones(((r.data ?? []) as Sesion[]).map((x) => ({ ...x, hora: x.hora.slice(0, 5) })))
    const m = await supabase
      .from('movimientos_saldo')
      .select('id, tipo, cantidad, motivo, creado_en')
      .order('creado_en', { ascending: false })
      .limit(30)
    setMovimientos(m.data ?? [])
    setCargando(false)
  }, [auth])
  useEffect(() => {
    void cargar()
  }, [cargar])

  async function alternar(s: Sesion) {
    const { error: fallo } = s.apuntada
      ? await supabase.rpc('desapuntarse_recuperacion', { p_sesion: s.sesion_id })
      : await supabase.rpc('apuntarse_recuperacion', { p_sesion: s.sesion_id })
    setError(fallo ? textoError(fallo.message) : '')
    await cargar()
  }

  const apuntadas = sesiones.filter((s) => s.apuntada).map((s) => s.sesion_id)
  const ahora = new Date()
  return (
    <section className="flex max-w-2xl flex-col gap-8">
      <div className="flex flex-col gap-1">
        <h1 className="text-3xl font-bold">Recuperar clases</h1>
        <p className="text-lg">
          Recuperaciones pendientes:{' '}
          <span className={`font-bold ${saldo !== null && saldo < 0 ? 'text-error' : ''}`}>
            {saldo ?? '…'}
          </span>
        </p>
        {saldo !== null && saldo < 0 ? (
          <p className="text-sm text-error">
            Están en negativo por una corrección en una lista. Habla con tu Dean.
          </p>
        ) : null}
        <p className="text-sm text-tinta-suave">
          Puedes recuperar en tu academia o en otra, hasta 2 horas antes de la clase.
        </p>
      </div>

      {error ? (
        <p role="alert" className="font-semibold text-error">
          {error}
        </p>
      ) : null}

      <div className="flex flex-col gap-3">
        <h2 className="text-xl font-bold">Sesiones disponibles</h2>
        {cargando ? <p className="text-tinta-suave">Cargando…</p> : null}
        {!cargando && sesiones.length === 0 ? (
          <p className="text-tinta-suave">
            No hay sesiones de otras clases en los próximos 60 días.
          </p>
        ) : null}
        <ul className="divide-y divide-linea overflow-hidden rounded-2xl border border-linea bg-superficie empty:hidden">
          {sesiones.map((s) => {
            const r = puedeApuntarse({
              saldo: saldo ?? 0,
              apuntadas: apuntadas.filter((id) => id !== s.sesion_id),
              sesionId: s.sesion_id,
              claseId: '',
              clasesMatriculadas: [],
              estado: 'activa',
              inicio: instanteMadrid(s.fecha, s.hora),
              ahora,
            })
            return (
              <li
                key={s.sesion_id}
                className="flex flex-wrap items-center justify-between gap-3 px-5 py-3"
              >
                <div>
                  <p className="font-semibold">{s.clase}</p>
                  <p className="text-sm text-tinta-suave">
                    {diaDe(s.fecha)} {s.fecha.slice(8)}/{s.fecha.slice(5, 7)} · {s.hora} ·{' '}
                    {s.academia}, {s.ciudad}
                  </p>
                  {s.apuntada ? (
                    <p className="mt-1 text-sm font-semibold text-profesor">Estás apuntado</p>
                  ) : null}
                </div>
                {s.apuntada ? (
                  <Button variant="outline" onPress={() => void alternar(s)}>
                    Quitar
                  </Button>
                ) : r.permitido ? (
                  <Button onPress={() => void alternar(s)}>Apuntarme</Button>
                ) : (
                  <p className="text-sm text-tinta-suave">{MOTIVOS[r.motivo]}</p>
                )}
              </li>
            )
          })}
        </ul>
      </div>

      <div className="flex flex-col gap-3">
        <h2 className="text-xl font-bold">Historial de recuperables</h2>
        {movimientos.length === 0 ? (
          <p className="text-tinta-suave">Aún no hay movimientos.</p>
        ) : (
          <Tabla
            columnas={['Movimiento', 'Fecha', 'Cantidad']}
            rejilla="sm:grid-cols-[minmax(0,2fr)_1fr_5rem]"
          >
            {movimientos.map((m) => (
              <Fila key={m.id}>
                <span className="font-bold">
                  {ETIQUETA[m.tipo] ?? m.tipo}
                  {m.motivo ? (
                    <span className="text-sm font-normal text-tinta-suave"> · {m.motivo}</span>
                  ) : null}
                </span>
                <span className="text-sm text-tinta-suave">
                  {new Date(m.creado_en).toLocaleDateString('es-ES', {
                    timeZone: 'Europe/Madrid',
                  })}
                </span>
                <span
                  className={`font-bold ${
                    ['usado', 'perdido'].includes(m.tipo) || m.cantidad < 0
                      ? 'text-error'
                      : 'text-profesor'
                  }`}
                >
                  {['usado', 'perdido'].includes(m.tipo) ? '-' : m.cantidad > 0 ? '+' : ''}
                  {m.cantidad}
                </span>
              </Fila>
            ))}
          </Tabla>
        )}
      </div>
    </section>
  )
}
