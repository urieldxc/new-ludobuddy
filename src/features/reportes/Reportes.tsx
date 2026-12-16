import { useEffect, useMemo, useState } from 'react'
import { useAuth } from '../../lib/auth/contexto'
import { supabase } from '../../lib/supabase/cliente'
import { NULO } from '../../lib/supabase/rpc'
import { compararAcademias } from '../../domain/comparativa'
import {
  filasAsistenciaClase,
  filasComparativa,
  filasDashboard,
  filasFicha,
  filasListadoAlumnos,
  filasPruebasSinApuntar,
  type DatosAlumno,
} from '../../domain/filasReporte'
import { plantilla, tiposPermitidos, type TipoReporte } from '../../domain/plantillas'
import { BotonesExportar, type DatosReporte } from './BotonesExportar'
import { resumenesDelAmbito, type PeriodoDatos } from './datos'

const TITULO: Record<TipoReporte, string> = {
  lista_sesion: 'Lista de una sesión',
  asistencia_clase: 'Asistencia de una clase',
  ficha_alumno: 'Ficha de un alumno',
  dashboard_academia: 'Dashboard de la academia',
  listado_alumnos: 'Listado de alumnos',
  pruebas_sin_apuntar: 'Clases de prueba sin apuntar',
  comparativa: 'Comparativa entre academias',
}

type Opcion = { id: string; nombre: string }

export function Reportes() {
  const { perfil } = useAuth()
  const rol =
    perfil?.rol === 'rector' || perfil?.rol === 'dean' || perfil?.rol === 'profesor'
      ? perfil.rol
      : null
  // La lista de una sesión se exporta desde la propia lista; aquí van el resto.
  const tipos = useMemo(
    () => (rol ? tiposPermitidos(rol).filter((t) => t !== 'lista_sesion') : []),
    [rol],
  )
  const [tipo, setTipo] = useState<TipoReporte>('asistencia_clase')
  const [periodos, setPeriodos] = useState<PeriodoDatos[]>([])
  const [periodoId, setPeriodoId] = useState('')
  const [desde, setDesde] = useState('')
  const [hasta, setHasta] = useState('')
  const [clases, setClases] = useState<Opcion[]>([])
  const [claseId, setClaseId] = useState('')
  const [academias, setAcademias] = useState<Opcion[]>([])
  const [academiaId, setAcademiaId] = useState('')
  const [alumnos, setAlumnos] = useState<Opcion[]>([])
  const [alumnoId, setAlumnoId] = useState('')
  const [elegidas, setElegidas] = useState<string[] | undefined>(undefined)

  useEffect(() => {
    void (async () => {
      const p = await supabase
        .from('periodos')
        .select('id, nombre, inicio, fin')
        .order('inicio', { ascending: false })
      setPeriodos(p.data ?? [])
      const hoy = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Madrid' })
      setPeriodoId(
        ((p.data ?? []).find((x) => x.inicio <= hoy && hoy <= x.fin) ?? p.data?.[0])?.id ?? '',
      )
      const c = await supabase.from('clases').select('id, nombre').order('nombre')
      setClases(c.data ?? [])
      setClaseId(c.data?.[0]?.id ?? '')
      const a = await supabase.from('academias').select('id, nombre').order('nombre')
      setAcademias(a.data ?? [])
      if (perfil?.rol === 'dean' || perfil?.rol === 'rector') {
        const al = await supabase
          .from('perfiles')
          .select('id, nombre')
          .eq('rol', 'alumno')
          .eq('estado', 'activo')
          .order('nombre')
        setAlumnos(al.data ?? [])
        setAlumnoId(al.data?.[0]?.id ?? '')
      }
    })()
  }, [perfil?.rol])

  useEffect(() => setElegidas(undefined), [tipo])

  if (!rol) return null
  const pl = plantilla(tipo, rol)
  const periodo = periodos.find((p) => p.id === periodoId)
  const academiaDean = academias.find((a) => a.id === perfil?.academia_id)?.nombre ?? ''
  const academiaElegida =
    rol === 'rector'
      ? (academias.find((a) => a.id === academiaId)?.nombre ?? 'Todas las academias')
      : academiaDean
  const academiaFiltro = rol === 'rector' ? academiaId || null : (perfil?.academia_id ?? null)

  async function cargar(): Promise<DatosReporte> {
    if (!periodo) throw new Error('Sin periodo')
    const rango = { desde: desde || undefined, hasta: hasta || undefined }
    const base = { titulo: TITULO[tipo], academia: academiaElegida, periodo, ...rango }
    if (tipo === 'asistencia_clase') {
      const r = await supabase.rpc('reporte_clase', {
        p_clase: claseId,
        p_desde: (desde || periodo.inicio) as string,
        p_hasta: (hasta || periodo.fin) as string,
      })
      if (r.error) throw r.error
      const clase = clases.find((c) => c.id === claseId)?.nombre ?? 'Clase'
      return {
        ...base,
        ambito: `Clase ${clase}`,
        filas: filasAsistenciaClase(
          (r.data ?? []).map((f) => ({
            fecha: f.fecha,
            nombre: f.nombre,
            tipo: f.tipo as 'regular' | 'recuperacion' | 'invitado',
            estado: f.estado as 'presente' | 'ausente',
            conAviso: f.con_aviso,
          })),
        ),
      }
    }
    if (tipo === 'pruebas_sin_apuntar') {
      const r = await supabase.rpc('invitados_sin_apuntar', { p_academia: academiaFiltro ?? NULO })
      if (r.error) throw r.error
      return {
        ...base,
        ambito: 'Invitados sin apuntar',
        filas: filasPruebasSinApuntar(
          (r.data ?? []).map((i) => ({
            nombre: i.nombre,
            correo: i.correo,
            telefono: i.telefono,
            dia: i.dia,
            asistio: i.asistio,
          })),
        ),
      }
    }
    const lista = await supabase.rpc('listado_alumnos', {
      p_academia: academiaFiltro ?? NULO,
      p_periodo: periodo.id,
    })
    if (lista.error) throw lista.error
    const datos: (DatosAlumno & { id: string })[] = (lista.data ?? []).map((a) => ({
      id: a.alumno_id,
      nombre: a.nombre,
      correo: a.correo,
      telefono: a.telefono,
      nacimiento: a.nacimiento,
      tutor: a.tutor_nombre ? { nombre: a.tutor_nombre, contacto: a.tutor_contacto ?? '' } : null,
      ludosportPlus: a.ludosport_plus,
      federado: a.federado,
    }))
    if (tipo === 'listado_alumnos')
      return { ...base, ambito: 'Alumnos activos', filas: filasListadoAlumnos(datos) }

    const res = await resumenesDelAmbito(periodo, academiaFiltro, rango)
    if (tipo === 'dashboard_academia') {
      return {
        ...base,
        ambito: 'Todos los alumnos',
        filas: filasDashboard(res.map((x) => ({ nombre: x.alumno.nombre, resumen: x.resumen }))),
      }
    }
    if (tipo === 'ficha_alumno') {
      const d = datos.find((x) => x.id === alumnoId)
      const r = res.find((x) => x.alumno.id === alumnoId)
      if (!d || !r) throw new Error('Alumno no encontrado')
      return { ...base, ambito: `Alumno ${d.nombre}`, filas: [filasFicha(d, r.resumen)] }
    }
    // comparativa
    const comp = compararAcademias(
      res.flatMap((x) =>
        x.alumno.academiaId ? [{ academiaId: x.alumno.academiaId, resumen: x.resumen }] : [],
      ),
    )
    return {
      ...base,
      ambito: 'Todas las academias',
      filas: filasComparativa(
        academias.map((a) => ({
          nombre: a.nombre,
          ...(comp.find((c) => c.academiaId === a.id) ?? {
            alumnos: 0,
            conDatos: 0,
            porcentajeMedio: null,
            ausenciasConAviso: 0,
            ausenciasSinAviso: 0,
            saldoTotal: 0,
            recuperablesPendientes: 0,
          }),
        })),
      ),
    }
  }

  const necesitaAcademia =
    rol === 'rector' &&
    ['dashboard_academia', 'listado_alumnos', 'pruebas_sin_apuntar'].includes(tipo)
  return (
    <section className="flex max-w-2xl flex-col gap-5">
      <h1 className="text-3xl font-bold">Reportes</h1>
      <p className="text-tinta-suave">
        {rol === 'profesor'
          ? 'Exporta la asistencia de tus clases: solo nombre y asistencia.'
          : 'Exporta los datos de tu ámbito en CSV o PDF.'}
      </p>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-1.5 text-sm font-semibold">
          Reporte
          <select
            className="campo"
            value={tipo}
            onChange={(e) => setTipo(e.target.value as TipoReporte)}
          >
            {tipos.map((t) => (
              <option key={t} value={t}>
                {TITULO[t]}
              </option>
            ))}
          </select>
        </label>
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
        {tipo === 'asistencia_clase' ? (
          <label className="flex flex-col gap-1.5 text-sm font-semibold">
            Clase
            <select className="campo" value={claseId} onChange={(e) => setClaseId(e.target.value)}>
              {clases.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nombre}
                </option>
              ))}
            </select>
          </label>
        ) : null}
        {tipo === 'ficha_alumno' ? (
          <label className="flex flex-col gap-1.5 text-sm font-semibold">
            Alumno
            <select
              className="campo"
              value={alumnoId}
              onChange={(e) => setAlumnoId(e.target.value)}
            >
              {alumnos.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.nombre}
                </option>
              ))}
            </select>
          </label>
        ) : null}
        {necesitaAcademia ? (
          <label className="flex flex-col gap-1.5 text-sm font-semibold">
            Academia
            <select
              className="campo"
              value={academiaId}
              onChange={(e) => setAcademiaId(e.target.value)}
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

      {pl?.editable ? (
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1 text-sm font-semibold">Columnas</legend>
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            {pl.disponibles.map((c) => {
              const activas = elegidas ?? pl.porDefecto
              return (
                <label key={c.clave} className="flex min-h-9 items-center gap-2">
                  <input
                    type="checkbox"
                    className="size-5"
                    checked={activas.includes(c.clave)}
                    onChange={(e) =>
                      setElegidas(
                        e.target.checked
                          ? [...activas, c.clave]
                          : activas.filter((k) => k !== c.clave),
                      )
                    }
                  />
                  {c.etiqueta}
                </label>
              )
            })}
          </div>
        </fieldset>
      ) : null}

      <BotonesExportar tipo={tipo} rol={rol} columnasElegidas={elegidas} cargar={cargar} />
    </section>
  )
}
