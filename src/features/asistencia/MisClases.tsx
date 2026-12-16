import { useCallback, useEffect, useState } from 'react'
import { Button } from '@heroui/react'
import { supabase } from '../../lib/supabase/cliente'
import { DIAS, hoyMadrid } from '../../lib/supabase/rpc'
import { instanteMadrid, puedeAvisar } from '../../lib/tiempo/tiempo'

type Proxima = { id: string; fecha: string; hora: string; clase: string }
type Pasada = {
  id: string
  estado: string
  con_aviso: boolean
  fecha: string
  hora: string
  clase: string
}

const diaDe = (f: string) => DIAS[(new Date(`${f}T00:00:00Z`).getUTCDay() + 6) % 7]
const fechaCorta = (f: string) => {
  const [, m, d] = f.split('-')
  return `${diaDe(f)} ${Number(d)}/${Number(m)}`
}

export function MisClases() {
  const [proximas, setProximas] = useState<Proxima[]>([])
  const [avisadas, setAvisadas] = useState<Set<string>>(new Set())
  const [historial, setHistorial] = useState<Pasada[]>([])
  const [mensaje, setMensaje] = useState<{ id: string; texto: string } | null>(null)
  const [cargando, setCargando] = useState(true)

  const cargar = useCallback(async () => {
    const mat = await supabase.from('matriculas').select('clase_id').is('hasta', null)
    const claseIds = (mat.data ?? []).map((m) => m.clase_id)
    const clases = claseIds.length
      ? await supabase.from('clases').select('id, nombre').in('id', claseIds)
      : { data: [] as { id: string; nombre: string }[] }
    const nombre = new Map((clases.data ?? []).map((c) => [c.id, c.nombre]))

    const ses = claseIds.length
      ? await supabase
          .from('sesiones')
          .select('id, fecha, hora, clase_id')
          .in('clase_id', claseIds)
          .eq('estado', 'activa')
          .gte('fecha', hoyMadrid())
          .order('fecha')
          .order('hora')
          .limit(12)
      : { data: [] }
    const futuras = (ses.data ?? []).filter(
      (s) => instanteMadrid(s.fecha, s.hora.slice(0, 5)) > new Date(),
    )
    setProximas(
      futuras.map((s) => ({
        id: s.id,
        fecha: s.fecha,
        hora: s.hora.slice(0, 5),
        clase: nombre.get(s.clase_id) ?? 'Clase',
      })),
    )

    const av = await supabase.from('avisos').select('sesion_id')
    setAvisadas(new Set((av.data ?? []).map((a) => a.sesion_id)))

    const as = await supabase.from('asistencias').select('sesion_id, estado, con_aviso').limit(60)
    const ids = (as.data ?? []).map((a) => a.sesion_id)
    const ss = ids.length
      ? await supabase.from('sesiones').select('id, fecha, hora, clase_id').in('id', ids)
      : { data: [] }
    const porId = new Map((ss.data ?? []).map((s) => [s.id, s]))
    const hist: Pasada[] = []
    for (const a of as.data ?? []) {
      const s = porId.get(a.sesion_id)
      if (!s) continue
      hist.push({
        id: a.sesion_id,
        estado: a.estado,
        con_aviso: a.con_aviso,
        fecha: s.fecha,
        hora: s.hora.slice(0, 5),
        clase: nombre.get(s.clase_id) ?? 'Clase',
      })
    }
    hist.sort((x, y) => (x.fecha < y.fecha ? 1 : -1))
    setHistorial(hist)
    setCargando(false)
  }, [])
  useEffect(() => {
    void cargar()
  }, [cargar])

  async function alternar(s: Proxima) {
    const quitar = avisadas.has(s.id)
    const { error } = quitar
      ? await supabase.rpc('cancelar_aviso', { p_sesion: s.id })
      : await supabase.rpc('avisar_ausencia', { p_sesion: s.id })
    if (error) {
      const tarde = /AVISO_TARDE/.test(error.message)
      setMensaje({
        id: s.id,
        texto: tarde
          ? 'Falta menos de 2 horas: ya no puedes cambiarlo aquí. Díselo a tu profesor.'
          : 'No se pudo guardar. Inténtalo de nuevo.',
      })
    } else setMensaje(null)
    await cargar()
  }

  const ahora = new Date()
  return (
    <section className="flex max-w-2xl flex-col gap-8">
      <div className="flex flex-col gap-3">
        <h1 className="text-3xl font-bold">Mis próximas clases</h1>
        {cargando ? <p className="text-tinta-suave">Cargando…</p> : null}
        {!cargando && proximas.length === 0 ? (
          <p className="text-tinta-suave">
            No tienes clases próximas. Cuando tu Dean te matricule en una, aparecerá aquí.
          </p>
        ) : null}
        <ul className="flex flex-col gap-2">
          {proximas.map((s) => {
            const avisada = avisadas.has(s.id)
            const abierto = puedeAvisar(s, ahora)
            return (
              <li
                key={s.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-linea bg-white px-4 py-3"
              >
                <div>
                  <p className="font-semibold">{s.clase}</p>
                  <p className="text-sm text-tinta-suave">
                    {fechaCorta(s.fecha)} · {s.hora}
                  </p>
                  {avisada ? (
                    <p className="mt-1 text-sm font-semibold text-error">
                      Has avisado de que no vas
                    </p>
                  ) : null}
                  {mensaje?.id === s.id ? (
                    <p role="alert" className="mt-1 text-sm text-error">
                      {mensaje.texto}
                    </p>
                  ) : null}
                </div>
                {abierto ? (
                  <Button
                    variant={avisada ? 'outline' : 'primary'}
                    onPress={() => void alternar(s)}
                  >
                    {avisada ? 'Quitar aviso' : 'Avisar de que no voy'}
                  </Button>
                ) : (
                  <p className="max-w-52 text-sm text-tinta-suave">
                    Falta menos de 2 horas. Si no vas, díselo a tu profesor.
                  </p>
                )}
              </li>
            )
          })}
        </ul>
      </div>

      <div className="flex flex-col gap-3">
        <h2 className="text-xl font-bold">Mi historial</h2>
        {historial.length === 0 ? (
          <p className="text-tinta-suave">Aún no hay asistencias registradas.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-linea rounded-xl border border-linea bg-white">
            {historial.map((h) => (
              <li key={h.id} className="flex items-center justify-between gap-3 px-4 py-2.5">
                <span>
                  {h.clase} · <span className="text-tinta-suave">{fechaCorta(h.fecha)}</span>
                </span>
                <span
                  className={
                    h.estado === 'presente'
                      ? 'font-semibold text-profesor'
                      : 'font-semibold text-error'
                  }
                >
                  {h.estado === 'presente'
                    ? 'Presente'
                    : h.con_aviso
                      ? 'Ausente con aviso'
                      : 'Ausente'}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}
