import { Etiqueta, Tabla } from '../../ui/Tabla'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../../lib/supabase/cliente'
import { DIAS, hoyMadrid } from '../../lib/supabase/rpc'
import { instanteMadrid } from '../../lib/tiempo/tiempo'

type Fila = { id: string; fecha: string; hora: string; estado: string; clase: string }

const diaDe = (f: string) => DIAS[(new Date(`${f}T00:00:00Z`).getUTCDay() + 6) % 7]
const sumarDias = (f: string, n: number) => {
  const d = new Date(`${f}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}

/** Sesiones de los últimos 7 días y los próximos 7: el profesor, el Dean o el Rector eligen cuál abrir. */
export function SesionesAsistencia() {
  const [filas, setFilas] = useState<Fila[]>([])
  const [cargando, setCargando] = useState(true)

  useEffect(() => {
    void (async () => {
      const hoy = hoyMadrid()
      const s = await supabase
        .from('sesiones')
        .select('id, fecha, hora, estado, clase_id')
        .gte('fecha', sumarDias(hoy, -7))
        .lte('fecha', sumarDias(hoy, 7))
        .order('fecha', { ascending: false })
        .order('hora', { ascending: false })
        .limit(200)
      const ids = [...new Set((s.data ?? []).map((x) => x.clase_id))]
      const c = ids.length
        ? await supabase.from('clases').select('id, nombre').in('id', ids)
        : { data: [] as { id: string; nombre: string }[] }
      const nombre = new Map((c.data ?? []).map((x) => [x.id, x.nombre]))
      setFilas(
        (s.data ?? []).map((x) => ({
          id: x.id,
          fecha: x.fecha,
          hora: x.hora.slice(0, 5),
          estado: x.estado,
          clase: nombre.get(x.clase_id) ?? 'Clase',
        })),
      )
      setCargando(false)
    })()
  }, [])

  const ahora = new Date()
  return (
    <section className="flex max-w-4xl flex-col gap-4">
      <h1 className="text-3xl font-bold">Pasar lista</h1>
      <p className="text-tinta-suave">Sesiones de la última semana y de la próxima.</p>
      {cargando ? <p className="text-tinta-suave">Cargando…</p> : null}
      {!cargando && filas.length === 0 ? (
        <p className="text-tinta-suave">No hay sesiones en estas fechas.</p>
      ) : null}
      {filas.length > 0 ? (
        <Tabla
          columnas={['Clase', 'Fecha', 'Hora', 'Estado']}
          rejilla="sm:grid-cols-[minmax(0,2fr)_1fr_5rem_9rem]"
        >
          {filas.map((f) => {
            const futura = instanteMadrid(f.fecha, f.hora) > ahora
            return (
              <li key={f.id}>
                <Link
                  to={`/asistencia/${f.id}`}
                  className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-5 py-3 transition-colors hover:bg-acento-suave/50 sm:grid sm:grid-cols-[minmax(0,2fr)_1fr_5rem_9rem]"
                >
                  <span className="truncate font-bold">{f.clase}</span>
                  <span className="text-sm text-tinta-suave">
                    {diaDe(f.fecha)} {f.fecha.slice(8)}/{f.fecha.slice(5, 7)}
                  </span>
                  <span className="text-sm">{f.hora}</span>
                  <Etiqueta tono={f.estado === 'cancelada' ? 'rojo' : futura ? 'gris' : 'verde'}>
                    {f.estado === 'cancelada'
                      ? 'Cancelada'
                      : futura
                        ? 'Aún no empieza'
                        : 'Abrir lista'}
                  </Etiqueta>
                </Link>
              </li>
            )
          })}
        </Tabla>
      ) : null}
    </section>
  )
}
