import { Avatar } from '../../ui/Avatar'
import { Tabla } from '../../ui/Tabla'
import { useEffect, useMemo, useState } from 'react'
import { useAuth } from '../../lib/auth/contexto'
import { supabase } from '../../lib/supabase/cliente'
import { NULO } from '../../lib/supabase/rpc'
import { filtrarPorRango, resumenAlumno, type FilaAsistencia } from '../../domain/dashboard'
import type { Movimiento } from '../../domain/saldo'
import type { Matricula } from '../../domain/suscripcion'
import { compararAcademias } from '../../domain/comparativa'
import { DetalleAlumno } from './DetalleAlumno'
import { AsistenciaPorForma } from './AsistenciaPorForma'
import { asistenciaPorForma, type Forma } from '../../domain/formas'

type Periodo = { id: string; nombre: string; inicio: string; fin: string }
type Alumno = { id: string; nombre: string; academia_id: string | null }
type Academia = { id: string; nombre: string }
type FilaRpc = {
  alumno_id: string
  fecha: string
  clase_id: string
  tipo: 'regular' | 'recuperacion'
  estado: 'presente' | 'ausente'
  con_aviso: boolean
}
type MovRow = Movimiento & { alumno_id: string }

export function Dashboard() {
  const { perfil } = useAuth()
  const [periodos, setPeriodos] = useState<Periodo[]>([])
  const [periodoId, setPeriodoId] = useState('')
  const [academias, setAcademias] = useState<Academia[]>([])
  const [academia, setAcademia] = useState('')
  const [alumnos, setAlumnos] = useState<Alumno[]>([])
  const [matriculas, setMatriculas] = useState<(Matricula & { alumno_id: string })[]>([])
  const [filas, setFilas] = useState<FilaRpc[]>([])
  const [movs, setMovs] = useState<MovRow[]>([])
  const [formasClase, setFormasClase] = useState<Map<string, Forma | null>>(new Map())
  const [formasAlumno, setFormasAlumno] = useState<Map<string, Forma[]>>(new Map())
  const [abierto, setAbierto] = useState<string | null>(null)
  const [cargando, setCargando] = useState(true)
  const [version, setVersion] = useState(0)
  const [desde, setDesde] = useState('')
  const [hasta, setHasta] = useState('')

  useEffect(() => {
    void (async () => {
      const p = await supabase
        .from('periodos')
        .select('id, nombre, inicio, fin')
        .order('inicio', { ascending: false })
      setPeriodos(p.data ?? [])
      const hoy = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Madrid' })
      const vigente = (p.data ?? []).find((x) => x.inicio <= hoy && hoy <= x.fin) ?? p.data?.[0]
      setPeriodoId(vigente?.id ?? '')
      if (perfil?.rol === 'rector') {
        const a = await supabase.from('academias').select('id, nombre').order('nombre')
        setAcademias(a.data ?? [])
      }
    })()
  }, [perfil?.rol])

  useEffect(() => {
    if (!periodoId) return
    void (async () => {
      setCargando(true)
      let q = supabase
        .from('perfiles')
        .select('id, nombre, academia_id')
        .eq('rol', 'alumno')
        .eq('estado', 'activo')
        .order('nombre')
      if (academia) q = q.eq('academia_id', academia)
      const al = await q
      setAlumnos(al.data ?? [])
      const mat = await supabase.from('matriculas').select('alumno_id, clase_id, desde, hasta')
      setMatriculas(
        (mat.data ?? []).map((m) => ({
          alumno_id: m.alumno_id,
          claseId: m.clase_id,
          desde: m.desde,
          hasta: m.hasta,
        })),
      )
      const [cl, ni] = await Promise.all([
        supabase.from('clases').select('id, forma'),
        supabase.rpc('niveles_visibles'),
      ])
      setFormasClase(new Map((cl.data ?? []).map((c) => [c.id, c.forma])))
      setFormasAlumno(new Map((ni.data ?? []).map((n) => [n.alumno_id, n.formas])))
      const d = await supabase.rpc('dashboard_asistencias', {
        p_periodo: periodoId,
        p_academia: academia || NULO,
      })
      setFilas((d.data ?? []) as FilaRpc[])
      const mv = await supabase
        .from('movimientos_saldo')
        .select('alumno_id, tipo, cantidad, periodo_id')
      setMovs(
        (mv.data ?? []).map((m) => ({
          alumno_id: m.alumno_id,
          tipo: m.tipo,
          cantidad: m.cantidad,
          periodo: m.periodo_id,
        })),
      )
      setCargando(false)
    })()
  }, [periodoId, academia, version])

  const periodo = periodos.find((p) => p.id === periodoId)
  const resumenes = useMemo(() => {
    if (!periodo) return []
    return alumnos.map((a) => ({
      alumno: a,
      r: resumenAlumno({
        periodo,
        periodoId,
        matriculas: matriculas.filter((m) => m.alumno_id === a.id),
        asistencias: filas
          .filter((f) => f.alumno_id === a.id)
          .map<FilaAsistencia>((f) => ({
            fecha: f.fecha,
            claseId: f.clase_id,
            tipo: f.tipo,
            estado: f.estado,
            conAviso: f.con_aviso,
          })),
        movimientos: movs.filter((m) => m.alumno_id === a.id),
        rango: { desde: desde || undefined, hasta: hasta || undefined },
      }),
    }))
  }, [alumnos, matriculas, filas, movs, periodo, periodoId, desde, hasta])

  const porForma = useMemo(() => {
    const delAlumnado = new Set(alumnos.map((a) => a.id))
    return asistenciaPorForma({
      filas: filtrarPorRango(
        filas.filter((f) => delAlumnado.has(f.alumno_id)),
        desde || undefined,
        hasta || undefined,
      ).map((f) => ({
        alumnoId: f.alumno_id,
        claseId: f.clase_id,
        fecha: f.fecha,
        tipo: f.tipo,
        estado: f.estado,
        conAviso: f.con_aviso,
      })),
      matriculas: matriculas
        .filter((m) => delAlumnado.has(m.alumno_id))
        .map((m) => ({
          alumnoId: m.alumno_id,
          claseId: m.claseId,
          desde: m.desde,
          hasta: m.hasta,
        })),
      claseDe: formasClase,
      formasAlumno,
    })
  }, [alumnos, filas, matriculas, formasClase, formasAlumno, desde, hasta])

  const comparativa = useMemo(
    () =>
      compararAcademias(
        resumenes.flatMap(({ alumno, r }) =>
          alumno.academia_id ? [{ academiaId: alumno.academia_id, resumen: r }] : [],
        ),
      ),
    [resumenes],
  )

  return (
    <section className="flex max-w-3xl flex-col gap-5">
      <h1 className="text-3xl font-bold">Dashboard</h1>
      <div className="flex flex-wrap gap-4">
        <label className="flex flex-col gap-1.5 text-sm font-semibold">
          Periodo
          <select
            className="campo"
            value={periodoId}
            onChange={(e) => setPeriodoId(e.target.value)}
          >
            {periodos.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nombre}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1.5 text-sm font-semibold">
          Desde
          <input
            type="date"
            className="campo"
            value={desde}
            onChange={(e) => setDesde(e.target.value)}
          />
        </label>
        <label className="flex flex-col gap-1.5 text-sm font-semibold">
          Hasta
          <input
            type="date"
            className="campo"
            value={hasta}
            onChange={(e) => setHasta(e.target.value)}
          />
        </label>
        {perfil?.rol === 'rector' ? (
          <label className="flex flex-col gap-1.5 text-sm font-semibold">
            Academia
            <select
              className="campo"
              value={academia}
              onChange={(e) => setAcademia(e.target.value)}
            >
              <option value="">Todas</option>
              {academias.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.nombre}
                </option>
              ))}
            </select>
          </label>
        ) : null}
      </div>

      {perfil?.rol === 'rector' && !academia && academias.length > 0 ? (
        <div className="flex flex-col gap-2">
          <h2 className="text-xl font-bold">Comparativa entre academias</h2>
          <ul className="flex flex-col divide-y divide-linea rounded-2xl border border-linea bg-superficie">
            {academias.map((ac) => {
              const c = comparativa.find((x) => x.academiaId === ac.id) ?? {
                academiaId: ac.id,
                alumnos: 0,
                conDatos: 0,
                porcentajeMedio: null,
                ausenciasSinAviso: 0,
                saldoTotal: 0,
              }
              return (
                <li
                  key={c.academiaId}
                  className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 px-4 py-3"
                >
                  <span className="font-semibold">{ac.nombre}</span>
                  <span className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
                    <span>
                      {c.porcentajeMedio === null
                        ? 'Sin datos'
                        : `${Math.round(c.porcentajeMedio)} % de asistencia media`}
                    </span>
                    <span>{c.alumnos === 1 ? '1 alumno' : `${c.alumnos} alumnos`}</span>
                    <span>
                      {c.ausenciasSinAviso === 1
                        ? '1 falta sin aviso'
                        : `${c.ausenciasSinAviso} faltas sin aviso`}
                    </span>
                    <span className={c.saldoTotal < 0 ? 'font-bold text-error' : ''}>
                      Recuperaciones pendientes: {c.saldoTotal}
                    </span>
                  </span>
                </li>
              )
            })}
          </ul>
        </div>
      ) : null}

      {!cargando ? <AsistenciaPorForma datos={porForma} /> : null}

      {cargando ? <p className="text-tinta-suave">Cargando…</p> : null}
      {!cargando && resumenes.length === 0 ? (
        <p className="text-tinta-suave">No hay alumnos activos.</p>
      ) : null}
      {resumenes.length > 0 ? (
        <Tabla
          columnas={['Alumno', 'Asistencia', 'Recuperaciones pendientes']}
          rejilla="sm:grid-cols-[minmax(0,2fr)_minmax(0,2fr)_14rem]"
        >
          {resumenes.map(({ alumno, r }) => (
            <li key={alumno.id}>
              <button
                type="button"
                aria-expanded={abierto === alumno.id}
                onClick={() => setAbierto(abierto === alumno.id ? null : alumno.id)}
                className="flex min-h-14 w-full flex-wrap items-center justify-between gap-x-4 gap-y-2 px-5 py-3 text-left transition-colors hover:bg-papel/50 sm:grid sm:grid-cols-[minmax(0,2fr)_minmax(0,2fr)_14rem]"
              >
                <span className="flex min-w-0 items-center gap-3">
                  <Avatar nombre={alumno.nombre} rol="alumno" className="size-9" />
                  <span className="truncate font-bold">{alumno.nombre}</span>
                </span>
                <span className="flex items-center gap-3 text-sm">
                  <span
                    aria-hidden="true"
                    className="hidden h-2 w-28 rounded-full bg-papel sm:block"
                  >
                    <span
                      className="block h-full rounded-full bg-profesor"
                      style={{ width: `${r.porcentaje ?? 0}%` }}
                    />
                  </span>
                  <span>
                    {r.porcentaje === null
                      ? 'Sin datos'
                      : `${Math.round(r.porcentaje)} % de asistencia`}
                  </span>
                </span>
                <span
                  className={`text-sm ${r.saldoNegativo ? 'font-bold text-error' : 'font-semibold'}`}
                >
                  <span className="sm:hidden">Recuperaciones pendientes: </span>
                  {r.saldo}
                </span>
              </button>
              {abierto === alumno.id && periodo ? (
                <DetalleAlumno
                  alumno={alumno}
                  resumen={r}
                  periodoId={periodoId}
                  rango={{ desde: desde || undefined, hasta: hasta || undefined }}
                  onCambio={() => setVersion((v) => v + 1)}
                />
              ) : null}
            </li>
          ))}
        </Tabla>
      ) : null}
    </section>
  )
}
