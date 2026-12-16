import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Button } from '@heroui/react'
import { useAuth } from '../../lib/auth/contexto'
import { supabase } from '../../lib/supabase/cliente'
import { DIAS } from '../../lib/supabase/rpc'
import { instanteMadrid } from '../../lib/tiempo/tiempo'
import { puedePasarLista, type MotivoDenegado } from '../../domain/plazos'
import { validarAsistenciaInvitado } from '../../domain/invitados'
import { Avatar } from '../../ui/Avatar'
import { Campo } from '../../ui/Campo'
import { BotonesExportar, type DatosReporte } from '../reportes/BotonesExportar'
import { filasListaSesion } from '../../domain/filasReporte'
import { Fila, Tabla } from '../../ui/Tabla'

type Fila = {
  clase: string
  id: string
  nombre: string
  estado: string | null
  con_aviso: boolean | null
  tipo: string | null
  guardado: boolean | null
  asistio: boolean | null
  es_menor: boolean | null
  tutor_consentimiento: boolean | null
  tutor_contacto: string | null
}
type Ses = {
  fecha: string
  hora: string
  estado: 'activa' | 'cancelada'
  sustituto_id: string | null
}
type Cambio = {
  creado_en: string
  antes: Record<string, unknown> | null
  despues: Record<string, unknown> | null
}

const MOTIVOS: Record<MotivoDenegado, string> = {
  futura: 'La sesión aún no ha empezado. Podrás pasar lista cuando empiece.',
  cancelada: 'La sesión está cancelada: no hay lista.',
  fuera_de_plazo: 'Ha pasado el plazo para corregir. Pide a tu Dean que la corrija.',
  sin_permiso: 'No puedes modificar esta lista.',
}

const diaDe = (f: string) => DIAS[(new Date(`${f}T00:00:00Z`).getUTCDay() + 6) % 7]

function textoError(msg: string): string {
  if (/INVITADO_MENOR/.test(msg))
    return 'Para un menor invitado indica el consentimiento del tutor y su contacto.'
  if (/INVITADO_REPETIDO/.test(msg)) return 'Ese correo o teléfono ya tiene su clase de prueba.'
  if (/LISTA_FUERA_DE_PLAZO/.test(msg)) return MOTIVOS.fuera_de_plazo
  if (/LISTA_FUTURA/.test(msg)) return MOTIVOS.futura
  if (/LISTA_CANCELADA/.test(msg)) return MOTIVOS.cancelada
  return 'No se pudo guardar. Inténtalo de nuevo.'
}

export function Lista() {
  const { id = '' } = useParams()
  const { perfil, sesion: auth } = useAuth()
  const [ses, setSes] = useState<Ses | null>(null)
  const [clase, setClase] = useState<{
    nombre: string
    profesor_id: string | null
    academia_id: string
  } | null>(null)
  const [plazo, setPlazo] = useState(24)
  const [filas, setFilas] = useState<Fila[]>([])
  const [cambios, setCambios] = useState<Cambio[]>([])
  const [error, setError] = useState('')
  const [ok, setOk] = useState(false)
  const [nuevo, setNuevo] = useState({ nombre: '', correo: '', telefono: '' })
  const [errorInvitado, setErrorInvitado] = useState('')

  const cargar = useCallback(async () => {
    const s = await supabase
      .from('sesiones')
      .select('fecha, hora, estado, sustituto_id, clase_id')
      .eq('id', id)
      .maybeSingle()
    if (!s.data) return
    setSes({ ...s.data, hora: s.data.hora.slice(0, 5) })
    const c = await supabase
      .from('clases')
      .select('nombre, profesor_id, academia_id')
      .eq('id', s.data.clase_id)
      .maybeSingle()
    setClase(c.data)
    const p = await supabase
      .from('config')
      .select('valor')
      .eq('clave', 'plazo_correccion_horas')
      .maybeSingle()
    setPlazo(Number(p.data?.valor ?? 24))
    const l = await supabase.rpc('obtener_lista', { p_sesion: id })
    setFilas((l.data ?? []) as Fila[])
    if (perfil?.rol === 'rector') {
      const a = await supabase
        .from('auditoria')
        .select('creado_en, antes, despues, registro')
        .like('registro', `${id}%`)
        .order('creado_en', { ascending: false })
      setCambios((a.data ?? []) as Cambio[])
    }
  }, [id, perfil?.rol])
  useEffect(() => {
    void cargar()
  }, [cargar])

  if (!perfil || !ses) return <p className="text-tinta-suave">Cargando…</p>
  if (perfil.rol === 'alumno') return null

  const uid = auth?.user.id
  const permiso = puedePasarLista({
    rol: perfil.rol,
    asignado: clase?.profesor_id === uid || ses.sustituto_id === uid,
    estado: ses.estado,
    inicio: instanteMadrid(ses.fecha, ses.hora),
    ahora: new Date(),
    plazoHoras: plazo,
  })
  const puedeEditar = permiso.permitido
  const gestiona = perfil.rol === 'dean' || perfil.rol === 'rector'
  const hoy = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Madrid' })
  const admiteInvitados = gestiona && ses.estado === 'activa' && ses.fecha >= hoy

  const alumnos = filas.filter((f) => f.clase === 'alumno')
  const invitados = filas.filter((f) => f.clase === 'invitado')

  const cambiar = (clave: 'alumno' | 'invitado', fid: string, parche: Partial<Fila>) =>
    setFilas((fs) => fs.map((f) => (f.clase === clave && f.id === fid ? { ...f, ...parche } : f)))

  async function guardar() {
    setError('')
    setOk(false)
    for (const i of invitados) {
      const faltas = validarAsistenciaInvitado({
        asistio: !!i.asistio,
        esMenor: !!i.es_menor,
        tutor: { consentimiento: !!i.tutor_consentimiento, contacto: i.tutor_contacto ?? '' },
      })
      if (faltas.length) {
        setError(`${i.nombre}: ${faltas[0]}`)
        return
      }
    }
    const { error: fallo } = await supabase.rpc('guardar_lista', {
      p_sesion: id,
      p_alumnos: alumnos.map((a) => ({ alumno_id: a.id, estado: a.estado ?? 'presente' })),
      p_invitados: invitados.map((i) => ({
        invitado_id: i.id,
        asistio: !!i.asistio,
        es_menor: !!i.es_menor,
        tutor_consentimiento: !!i.tutor_consentimiento,
        tutor_contacto: i.tutor_contacto ?? '',
      })),
    })
    if (fallo) setError(textoError(fallo.message))
    else {
      setOk(true)
      await cargar()
    }
  }

  async function cargarReporte(): Promise<DatosReporte> {
    const a = await supabase
      .from('academias')
      .select('nombre')
      .eq('id', clase?.academia_id ?? '')
      .maybeSingle()
    const p = await supabase
      .from('periodos')
      .select('nombre, inicio, fin')
      .lte('inicio', ses?.fecha ?? '')
      .gte('fin', ses?.fecha ?? '')
      .maybeSingle()
    return {
      titulo: 'Lista de la sesión',
      academia: a.data?.nombre ?? '',
      ambito: `${clase?.nombre ?? 'Clase'} · ${ses?.fecha.split('-').reverse().join('/')} ${ses?.hora}`,
      periodo: p.data ?? { nombre: '', inicio: ses?.fecha ?? '', fin: ses?.fecha ?? '' },
      desde: ses?.fecha,
      hasta: ses?.fecha,
      filas: filasListaSesion(
        filas.map((f) =>
          f.clase === 'invitado'
            ? { clase: 'invitado' as const, nombre: f.nombre, asistio: f.asistio }
            : {
                clase: 'alumno' as const,
                nombre: f.nombre,
                tipo: f.tipo === 'recuperacion' ? ('recuperacion' as const) : ('regular' as const),
                estado: f.estado === 'ausente' ? ('ausente' as const) : ('presente' as const),
                conAviso: !!f.con_aviso,
              },
        ),
      ),
    }
  }

  async function registrarInvitado(e: FormEvent) {
    e.preventDefault()
    setErrorInvitado('')
    const { error: fallo } = await supabase.rpc('registrar_invitado', {
      p_sesion: id,
      p_nombre: nuevo.nombre,
      p_correo: nuevo.correo,
      p_telefono: nuevo.telefono,
    })
    if (fallo) {
      setErrorInvitado(
        /INVITADO_REPETIDO/.test(fallo.message)
          ? 'Ese correo o teléfono ya tiene su clase de prueba.'
          : 'Revisa el nombre, un correo válido y un teléfono de al menos 9 cifras.',
      )
      return
    }
    setNuevo({ nombre: '', correo: '', telefono: '' })
    await cargar()
  }

  return (
    <section className="flex max-w-3xl flex-col gap-5">
      <Link to="/asistencia" className="text-sm font-semibold underline underline-offset-4">
        ← Sesiones
      </Link>
      <div>
        <h1 className="text-3xl font-bold">{clase?.nombre ?? 'Clase'}</h1>
        <p className="text-tinta-suave">
          {diaDe(ses.fecha)} {ses.fecha.slice(8)}/{ses.fecha.slice(5, 7)} · {ses.hora}
        </p>
      </div>

      {!permiso.permitido ? (
        <p
          role="status"
          className="rounded-xl border border-linea bg-superficie px-4 py-3 font-semibold"
        >
          {MOTIVOS[permiso.motivo]}
        </p>
      ) : permiso.fueraDePlazo ? (
        <p role="status" className="rounded-xl border border-linea bg-superficie px-4 py-3 text-sm">
          Estás corrigiendo fuera de plazo. El cambio queda registrado.
        </p>
      ) : null}

      <Tabla columnas={['Alumno', 'Asistencia']} rejilla="sm:grid-cols-[minmax(0,1fr)_auto]">
        {alumnos.length === 0 ? (
          <li className="px-5 py-3 text-tinta-suave">
            No hay alumnos matriculados en esta sesión.
          </li>
        ) : null}
        {alumnos.map((a) => (
          <Fila key={a.id}>
            <div className="flex min-w-0 items-center gap-3">
              <Avatar nombre={a.nombre} rol="alumno" className="size-9" />
              <div className="min-w-0">
                <p className="truncate font-bold">{a.nombre}</p>
                {a.con_aviso ? (
                  <p className="text-sm text-tinta-suave">avisó de que no venía</p>
                ) : null}
              </div>
            </div>
            <span
              className="flex gap-1 rounded-xl bg-papel p-1"
              role="group"
              aria-label={`Asistencia de ${a.nombre}`}
            >
              {(['presente', 'ausente'] as const).map((e) => (
                <button
                  key={e}
                  type="button"
                  disabled={!puedeEditar}
                  aria-pressed={a.estado === e}
                  onClick={() => cambiar('alumno', a.id, { estado: e })}
                  className={`min-h-10 min-w-24 rounded-lg px-3 text-sm font-bold disabled:opacity-50 ${
                    a.estado === e
                      ? e === 'presente'
                        ? 'bg-profesor text-superficie'
                        : 'bg-error text-superficie'
                      : 'text-tinta-suave'
                  }`}
                >
                  {e === 'presente' ? 'Presente' : 'Ausente'}
                </button>
              ))}
            </span>
          </Fila>
        ))}
      </Tabla>

      {invitados.length > 0 ? (
        <div className="flex flex-col gap-2">
          <h2 className="text-xl font-bold">Invitados a clase de prueba</h2>
          <ul className="flex flex-col divide-y divide-linea rounded-2xl border border-linea bg-superficie">
            {invitados.map((i) => (
              <li key={i.id} className="flex flex-col gap-2 px-4 py-3">
                <label className="flex min-h-11 items-center gap-3 font-semibold">
                  <input
                    type="checkbox"
                    className="size-5"
                    disabled={!puedeEditar}
                    checked={!!i.asistio}
                    onChange={(e) => cambiar('invitado', i.id, { asistio: e.target.checked })}
                  />
                  {i.nombre} vino
                </label>
                {i.asistio ? (
                  <div className="flex flex-col gap-2 pl-8">
                    <label className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        className="size-5"
                        disabled={!puedeEditar}
                        checked={!!i.es_menor}
                        onChange={(e) => cambiar('invitado', i.id, { es_menor: e.target.checked })}
                      />
                      Es menor de edad
                    </label>
                    {i.es_menor ? (
                      <>
                        <label className="flex items-center gap-3">
                          <input
                            type="checkbox"
                            className="size-5"
                            disabled={!puedeEditar}
                            checked={!!i.tutor_consentimiento}
                            onChange={(e) =>
                              cambiar('invitado', i.id, { tutor_consentimiento: e.target.checked })
                            }
                          />
                          Su tutor da el consentimiento
                        </label>
                        <Campo
                          id={`tutor-${i.id}`}
                          etiqueta="Contacto del tutor"
                          disabled={!puedeEditar}
                          value={i.tutor_contacto ?? ''}
                          onChange={(e) =>
                            cambiar('invitado', i.id, { tutor_contacto: e.target.value })
                          }
                        />
                      </>
                    ) : null}
                  </div>
                ) : null}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {error ? (
        <p role="alert" className="font-semibold text-error">
          {error}
        </p>
      ) : null}
      {ok ? (
        <p role="status" className="font-semibold text-profesor">
          Lista guardada.
        </p>
      ) : null}
      <BotonesExportar tipo="lista_sesion" rol={perfil.rol} cargar={cargarReporte} />
      {puedeEditar ? (
        <Button className="self-start" onPress={() => void guardar()}>
          Guardar lista
        </Button>
      ) : null}

      {admiteInvitados ? (
        <form
          onSubmit={(e) => void registrarInvitado(e)}
          className="flex flex-col gap-3 border-t border-linea pt-5"
        >
          <h2 className="text-xl font-bold">Registrar invitado</h2>
          <Campo
            id="inv-nombre"
            etiqueta="Nombre"
            value={nuevo.nombre}
            onChange={(e) => setNuevo({ ...nuevo, nombre: e.target.value })}
          />
          <Campo
            id="inv-correo"
            etiqueta="Correo"
            type="email"
            value={nuevo.correo}
            onChange={(e) => setNuevo({ ...nuevo, correo: e.target.value })}
          />
          <Campo
            id="inv-tel"
            etiqueta="Teléfono"
            type="tel"
            value={nuevo.telefono}
            onChange={(e) => setNuevo({ ...nuevo, telefono: e.target.value })}
          />
          {errorInvitado ? (
            <p role="alert" className="text-sm font-semibold text-error">
              {errorInvitado}
            </p>
          ) : null}
          <Button type="submit" variant="outline" className="self-start">
            Registrar invitado
          </Button>
        </form>
      ) : null}

      {cambios.length > 0 ? (
        <div className="flex flex-col gap-2 border-t border-linea pt-5">
          <h2 className="text-xl font-bold">Cambios registrados</h2>
          <ul className="flex flex-col gap-1 text-sm">
            {cambios.map((c, n) => (
              <li key={n}>
                {new Date(c.creado_en).toLocaleString('es-ES', { timeZone: 'Europe/Madrid' })}:{' '}
                {String(c.antes?.estado ?? c.antes?.asistio ?? '')} →{' '}
                {String(c.despues?.estado ?? c.despues?.asistio ?? '')}
                {c.despues?.fuera_de_plazo ? ' (fuera de plazo)' : ''}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  )
}
