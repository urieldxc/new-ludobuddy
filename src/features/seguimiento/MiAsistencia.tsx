import { useEffect, useMemo, useState } from 'react'
import { useAuth } from '../../lib/auth/contexto'
import { supabase } from '../../lib/supabase/cliente'
import { resumenAlumno } from '../../domain/dashboard'
import { seguimientoAusencias } from '../../domain/seguimiento'
import { cargarSeguimiento, type DatosSeguimiento } from './seguimiento'
import { ListaAusencias } from './ListaAusencias'

type Periodo = { id: string; nombre: string; inicio: string; fin: string }
type Recuperacion = {
  sesion_id: string
  fecha: string
  hora: string
  clase: string
  academia: string
  apuntada: boolean
}

const fecha = (f: string) => f.split('-').reverse().join('/')

export function MiAsistencia() {
  const { sesion: auth } = useAuth()
  const [periodo, setPeriodo] = useState<Periodo | null>(null)
  const [datos, setDatos] = useState<DatosSeguimiento | null>(null)
  const [apuntadas, setApuntadas] = useState<Recuperacion[]>([])
  const [cargando, setCargando] = useState(true)

  useEffect(() => {
    if (!auth) return
    void (async () => {
      const p = await supabase
        .from('periodos')
        .select('id, nombre, inicio, fin')
        .order('inicio', { ascending: false })
      const hoy = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Madrid' })
      const vigente = (p.data ?? []).find((x) => x.inicio <= hoy && hoy <= x.fin) ?? null
      setPeriodo(vigente)
      if (vigente) setDatos(await cargarSeguimiento(auth.user.id, vigente.id))
      const r = await supabase.rpc('sesiones_recuperables')
      setApuntadas(((r.data ?? []) as Recuperacion[]).filter((s) => s.apuntada))
      setCargando(false)
    })()
  }, [auth])

  const resumen = useMemo(
    () =>
      periodo && datos
        ? resumenAlumno({
            periodo,
            periodoId: periodo.id,
            matriculas: datos.matriculas,
            asistencias: datos.asistencias,
            movimientos: datos.movimientos,
          })
        : null,
    [periodo, datos],
  )
  const ausencias = useMemo(
    () => (datos ? seguimientoAusencias(datos.seguimiento, datos.concesiones) : []),
    [datos],
  )

  if (cargando) return <p className="text-tinta-suave">Cargando…</p>
  if (!periodo || !datos || !resumen) {
    return <p className="text-tinta-suave">No hay un periodo vigente.</p>
  }

  return (
    <section className="flex max-w-2xl flex-col gap-8">
      <div>
        <h1 className="text-3xl font-bold">Mi asistencia</h1>
        <p className="text-tinta-suave">Periodo {periodo.nombre}</p>
      </div>

      <div className="flex flex-wrap items-end gap-x-8 gap-y-2 rounded-xl border border-linea bg-white px-5 py-4">
        <p className="font-display text-5xl font-bold">
          {resumen.porcentaje === null ? 'Sin datos' : `${Math.round(resumen.porcentaje)} %`}
        </p>
        <p className="pb-1 text-tinta-suave">
          {resumen.porcentaje === null
            ? 'Aún no hay clases registradas.'
            : `${resumen.asistidas} de ${resumen.suscritas} clases. Las recuperaciones (${resumen.recuperacionesRealizadas}) van aparte.`}
        </p>
      </div>

      {apuntadas.length > 0 ? (
        <div className="flex flex-col gap-3">
          <h2 className="text-xl font-bold">Recuperaciones apuntadas</h2>
          <ul className="flex flex-col divide-y divide-linea rounded-xl border border-linea bg-white">
            {apuntadas.map((s) => (
              <li key={s.sesion_id} className="px-4 py-2.5">
                {s.clase} · {fecha(s.fecha)} {s.hora.slice(0, 5)}
                <span className="text-tinta-suave"> · {s.academia}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="flex flex-col gap-3">
        <h2 className="text-xl font-bold">Mis ausencias</h2>
        <ListaAusencias ausencias={ausencias} />
      </div>

      <div className="flex flex-col gap-3">
        <h2 className="text-xl font-bold">Historial de sesiones</h2>
        {datos.filas.length === 0 ? (
          <p className="text-tinta-suave">Aún no hay asistencias registradas.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-linea rounded-xl border border-linea bg-white">
            {[...datos.filas].reverse().map((f) => (
              <li
                key={f.sesion_id}
                className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5"
              >
                <span>
                  {f.clase} <span className="text-tinta-suave">· {fecha(f.fecha)}</span>
                  {f.tipo === 'recuperacion' ? (
                    <span className="text-tinta-suave"> · recuperación</span>
                  ) : null}
                </span>
                <span
                  className={
                    f.estado === 'presente'
                      ? 'font-semibold text-profesor'
                      : 'font-semibold text-error'
                  }
                >
                  {f.estado === 'presente'
                    ? 'Presente'
                    : f.con_aviso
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
