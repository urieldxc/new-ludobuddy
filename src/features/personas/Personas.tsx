import { useCallback, useEffect, useState } from 'react'
import { Button } from '@heroui/react'
import { supabase } from '../../lib/supabase/cliente'
import { useAuth, type Perfil, type EstadoCuenta } from '../../lib/auth/contexto'
import { esMenorDeEdad } from '../../domain/constantes'
import { Avatar } from '../../ui/Avatar'
import { ROL_ETIQUETA } from '../../ui/roles'
import { CambiosPendientes } from './CambiosPendientes'
import { Etiqueta, Fila, Tabla } from '../../ui/Tabla'
import { filtrarPersonas, type FiltroPersonas } from '../../domain/personas'
import { BarraFiltros } from './BarraFiltros'
import { AscensosPendientes } from '../niveles/AscensosPendientes'
import { usePendientes } from '../../lib/pendientes/pendientes'

type Tutor = { alumno_id: string; nombre: string; contacto: string }
const ETIQUETA_ESTADO: Record<EstadoCuenta, string> = {
  pendiente: 'Pendiente',
  activo: 'Activa',
  rechazado: 'Rechazada',
  desactivado: 'Desactivada',
}
const hoyISO = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Madrid' })

/** Cuentas y acciones sobre ellas; las usan las pestañas de Personas (spec 010). */
function usePersonas() {
  const { perfil: yo } = useAuth()
  const [personas, setPersonas] = useState<Perfil[] | null>(null)
  const [tutores, setTutores] = useState<Record<string, Tutor>>({})
  const [academias, setAcademias] = useState<Record<string, string>>({})
  const [error, setError] = useState('')

  const cargar = useCallback(async () => {
    const [p, t, a] = await Promise.all([
      supabase
        .from('perfiles')
        .select('*')
        .neq('id', yo?.id ?? '')
        .order('creado_en'),
      supabase.from('tutores').select('alumno_id, nombre, contacto'),
      supabase.from('academias').select('id, nombre'),
    ])
    setPersonas(p.data ?? [])
    setTutores(Object.fromEntries((t.data ?? []).map((x) => [x.alumno_id, x])))
    setAcademias(Object.fromEntries((a.data ?? []).map((x) => [x.id, x.nombre])))
  }, [yo?.id])
  useEffect(() => {
    void cargar()
  }, [cargar])

  async function accion(
    nombre: 'aprobar_cuenta' | 'rechazar_cuenta' | 'desactivar_cuenta' | 'reactivar_cuenta',
    id: string,
    motivo?: string,
  ) {
    setError('')
    const { error: fallo } =
      nombre === 'rechazar_cuenta'
        ? await supabase.rpc(nombre, { p_id: id, p_motivo: motivo })
        : await supabase.rpc(nombre, { p_id: id })
    if (fallo) setError('No se pudo completar la acción.')
    await cargar()
  }

  return { yo, personas, tutores, academias, error, cargar, accion }
}

function Aviso({ error }: { error: string }) {
  return error ? (
    <p role="alert" className="font-semibold text-error">
      {error}
    </p>
  ) : null
}

/** Pestaña Pendientes: altas por aprobar y cambios de datos. */
export function Pendientes() {
  const { yo, personas, tutores, academias, error, cargar, accion: resolver } = usePersonas()
  const { recargar } = usePendientes()
  const accion = async (...args: Parameters<typeof resolver>) => {
    await resolver(...args)
    recargar()
  }
  const pendientes = (personas ?? []).filter((p) => p.estado === 'pendiente')

  return (
    <div className="flex flex-col gap-8">
      <Aviso error={error} />
      <div className="flex flex-col gap-3">
        <h2 className="text-xl font-bold">Solicitudes pendientes</h2>
        {personas && pendientes.length === 0 ? (
          <p className="text-tinta-suave">No hay solicitudes pendientes.</p>
        ) : null}
        <ul className="flex flex-col gap-3">
          {pendientes.map((p) => (
            <Solicitud
              key={p.id}
              p={p}
              tutor={tutores[p.id]}
              academia={academias[p.academia_id ?? '']}
              menor={p.rol === 'alumno' && esMenorDeEdad(p.nacimiento, hoyISO())}
              onAprobar={() => accion('aprobar_cuenta', p.id)}
              onRechazar={(m) => accion('rechazar_cuenta', p.id, m)}
            />
          ))}
        </ul>
      </div>

      {yo ? (
        <CambiosPendientes
          yoId={yo.id}
          onResuelto={() => {
            void cargar()
            recargar()
          }}
        />
      ) : null}

      <AscensosPendientes onCambio={recargar} />
    </div>
  )
}

/** Pestaña Equipo: cuentas de profesores, Deans y Rectores ya resueltas, con búsqueda y filtros. */
export function Equipo() {
  const { yo, personas, academias, error, accion } = usePersonas()
  const [filtro, setFiltro] = useState<FiltroPersonas>({})
  const equipo = (personas ?? []).filter((p) => p.rol !== 'alumno' && p.estado !== 'pendiente')
  const visibles = filtrarPersonas(equipo, filtro)
  const listaAcademias =
    yo?.rol === 'rector'
      ? Object.entries(academias).map(([id, nombre]) => ({ id, nombre }))
      : undefined

  return (
    <div className="flex flex-col gap-4">
      <Aviso error={error} />
      <BarraFiltros filtro={filtro} onCambio={setFiltro} academias={listaAcademias} />
      {personas && equipo.length === 0 ? (
        <p className="text-tinta-suave">Aún no hay profesores ni Deans.</p>
      ) : null}
      {equipo.length > 0 && visibles.length === 0 ? (
        <p className="text-tinta-suave">Ninguna cuenta coincide con la búsqueda.</p>
      ) : null}
      {visibles.length > 0 ? (
        <Tabla
          columnas={['Nombre', 'Rol', 'Academia', 'Estado', '']}
          rejilla="sm:grid-cols-[minmax(0,2fr)_1fr_1fr_1fr_8rem]"
        >
          {visibles.map((p) => (
            <Fila key={p.id}>
              <div className="flex min-w-0 items-center gap-3">
                <Avatar nombre={p.nombre} rol={p.rol} className="size-9" />
                <p className="truncate font-bold">{p.nombre}</p>
              </div>
              <span className="text-sm">{ROL_ETIQUETA[p.rol]}</span>
              <span className="truncate text-sm text-tinta-suave">
                {academias[p.academia_id ?? ''] ?? 'Sin academia'}
              </span>
              <Etiqueta tono={p.estado === 'activo' ? 'verde' : 'gris'}>
                {ETIQUETA_ESTADO[p.estado]}
              </Etiqueta>
              <span className="sm:justify-self-end">
                {p.estado === 'activo' ? (
                  <Button
                    size="sm"
                    variant="outline"
                    onPress={() => void accion('desactivar_cuenta', p.id)}
                  >
                    Desactivar
                  </Button>
                ) : null}
                {p.estado === 'desactivado' ? (
                  <Button
                    size="sm"
                    variant="outline"
                    onPress={() => void accion('reactivar_cuenta', p.id)}
                  >
                    Reactivar
                  </Button>
                ) : null}
              </span>
            </Fila>
          ))}
        </Tabla>
      ) : null}
    </div>
  )
}

function Solicitud({
  p,
  tutor,
  academia,
  menor,
  onAprobar,
  onRechazar,
}: {
  p: Perfil
  tutor?: Tutor
  academia?: string
  menor: boolean
  onAprobar: () => void
  onRechazar: (motivo: string) => void
}) {
  const [rechazando, setRechazando] = useState(false)
  const [motivo, setMotivo] = useState('')
  return (
    <li className="flex flex-col gap-3 rounded-2xl border border-linea bg-superficie p-5">
      <div className="flex items-center gap-3">
        <Avatar nombre={p.nombre} rol={p.rol} />
        <div className="min-w-0">
          <p className="truncate font-semibold">{p.nombre}</p>
          <p className="truncate text-sm text-tinta-suave">
            {ROL_ETIQUETA[p.rol]} · {academia ?? 'Sin academia'}
          </p>
        </div>
      </div>
      <p className="text-sm text-tinta-suave">
        {p.correo} · {p.telefono} · Nacimiento: {p.nacimiento}
      </p>
      {menor ? (
        <p className="rounded-lg bg-papel p-3 text-sm">
          <strong>Menor de edad.</strong>{' '}
          {tutor
            ? `Tutor: ${tutor.nombre} (${tutor.contacto}), con consentimiento declarado. Verifícalo antes de aprobar.`
            : 'Sin datos de tutor.'}
        </p>
      ) : null}
      {rechazando ? (
        <div className="flex flex-col gap-2">
          <label htmlFor={`m-${p.id}`} className="text-sm font-semibold">
            Motivo (opcional)
          </label>
          <input
            id={`m-${p.id}`}
            className="campo"
            value={motivo}
            onChange={(e) => setMotivo(e.target.value)}
          />
          <div className="flex gap-2">
            <Button size="sm" variant="danger" onPress={() => onRechazar(motivo)}>
              Rechazar solicitud
            </Button>
            <Button size="sm" variant="ghost" onPress={() => setRechazando(false)}>
              Cancelar
            </Button>
          </div>
        </div>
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
    </li>
  )
}
