import { Button } from '@heroui/react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { lunesDe, sumarDias } from '../../domain/calendario'
import { DIAS, hoyMadrid } from '../../lib/supabase/rpc'
import { instanteMadrid } from '../../lib/tiempo/tiempo'
import { CalendarioSemanal } from '../../ui/CalendarioSemanal'
import { Etiqueta, Tabla } from '../../ui/Tabla'
import { useSesiones, type SesionFila } from './useSesiones'

const diaDe = (f: string) => DIAS[(new Date(`${f}T00:00:00Z`).getUTCDay() + 6) % 7]

const textoEstado = (f: SesionFila, ahora: Date) =>
  f.estado === 'cancelada'
    ? 'Cancelada'
    : instanteMadrid(f.fecha, f.hora) > ahora
      ? 'Aún no empieza'
      : 'Abrir lista'

/** Sesiones de hoy para pasar lista: una sola se abre con un gesto; si hay varias se elige (spec 011, R9, R10). */
export function SesionesHoy() {
  const hoy = hoyMadrid()
  const { filas, cargando } = useSesiones(hoy, hoy)
  const ahora = new Date()
  const delDia = [...filas].sort((a, b) => a.hora.localeCompare(b.hora))

  return (
    <section className="flex flex-col gap-3" aria-labelledby="titulo-hoy">
      <h2 id="titulo-hoy" className="text-xl font-bold">
        Hoy, {diaDe(hoy).toLowerCase()} {hoy.slice(8)}/{hoy.slice(5, 7)}
      </h2>
      {cargando ? <p className="text-tinta-suave">Cargando…</p> : null}
      {!cargando && delDia.length === 0 ? (
        <p className="text-tinta-suave">
          Hoy no hay sesiones. Puedes abrir otro día desde el calendario.
        </p>
      ) : null}
      {delDia.length > 1 ? (
        <p className="text-tinta-suave">Hay {delDia.length} sesiones hoy: elige cuál.</p>
      ) : null}
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {delDia.map((f) => (
          <li key={f.id}>
            <Link
              to={`/asistencia/${f.id}`}
              className={`flex min-h-20 items-center justify-between gap-3 rounded-2xl border p-4 transition-colors hover:border-acento ${
                f.estado === 'cancelada'
                  ? 'border-linea bg-papel text-tinta-suave'
                  : 'border-acento/40 bg-acento-suave'
              }`}
            >
              <span className="flex min-w-0 flex-col">
                <span className="text-2xl font-bold">{f.hora}</span>
                <span
                  className={`truncate font-bold ${f.estado === 'cancelada' ? 'line-through' : ''}`}
                >
                  {f.clase}
                </span>
              </span>
              <Etiqueta tono={f.estado === 'cancelada' ? 'rojo' : 'verde'}>
                {delDia.length === 1 && f.estado !== 'cancelada'
                  ? 'Pasar lista'
                  : textoEstado(f, ahora)}
              </Etiqueta>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

/** Calendario de la semana visible con las sesiones; pulsar una la abre (R11). */
export function CalendarioSesiones() {
  const [lunes, setLunes] = useState(() => lunesDe(hoyMadrid()))
  const navegar = useNavigate()
  const { filas } = useSesiones(lunes, sumarDias(lunes, 6))
  return (
    <CalendarioSemanal
      lunes={lunes}
      onSemana={setLunes}
      onElegir={(id) => navegar(`/asistencia/${id}`)}
      eventos={filas.map((f) => ({
        id: f.id,
        fecha: f.fecha,
        hora: f.hora,
        titulo: f.clase,
        forma: f.forma,
        estado: f.estado === 'cancelada' ? 'cancelada' : 'normal',
      }))}
    />
  )
}

/** Tabla de sesiones de los últimos 7 días y los próximos 7 (la vista "como lista"). */
export function TablaSesiones() {
  const hoy = hoyMadrid()
  const { filas, cargando } = useSesiones(sumarDias(hoy, -7), sumarDias(hoy, 7))
  const ahora = new Date()
  return (
    <section className="flex flex-col gap-4">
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
          {filas.map((f) => (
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
                <Etiqueta
                  tono={
                    f.estado === 'cancelada'
                      ? 'rojo'
                      : instanteMadrid(f.fecha, f.hora) > ahora
                        ? 'gris'
                        : 'verde'
                  }
                >
                  {textoEstado(f, ahora)}
                </Etiqueta>
              </Link>
            </li>
          ))}
        </Tabla>
      ) : null}
    </section>
  )
}

/** Pasar lista: hoy y calendario; la tabla de sesiones solo sale con "Ver como lista" (R12). */
export function SesionesAsistencia() {
  const [lista, setLista] = useState(false)
  return (
    <div className="flex max-w-5xl flex-col gap-6">
      <SesionesHoy />
      <div className="flex">
        <Button variant="secondary" aria-pressed={lista} onPress={() => setLista((v) => !v)}>
          {lista ? 'Ver calendario' : 'Ver como lista'}
        </Button>
      </div>
      {lista ? <TablaSesiones /> : <CalendarioSesiones />}
    </div>
  )
}
