import { Etiqueta, Fila, Tabla } from '../../ui/Tabla'
import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Button } from '@heroui/react'
import { supabase } from '../../lib/supabase/cliente'
import { DIAS, NULO, hoyMadrid } from '../../lib/supabase/rpc'
import { Campo } from '../../ui/Campo'

type Sesion = {
  id: string
  fecha: string
  hora: string
  estado: 'activa' | 'cancelada'
  es_extra: boolean
  sustituto_id: string | null
}
type Persona = { id: string; nombre: string }

export function Sesiones() {
  const { id = '' } = useParams()
  const [clase, setClase] = useState<{ nombre: string; academia_id: string } | null>(null)
  const [sesiones, setSesiones] = useState<Sesion[]>([])
  const [profesores, setProfesores] = useState<Persona[]>([])
  const [extra, setExtra] = useState({ fecha: '', hora: '18:00' })
  const [error, setError] = useState('')

  const cargar = useCallback(async () => {
    const c = await supabase.from('clases').select('nombre, academia_id').eq('id', id).maybeSingle()
    setClase(c.data)
    const s = await supabase
      .from('sesiones')
      .select('id, fecha, hora, estado, es_extra, sustituto_id')
      .eq('clase_id', id)
      .gte('fecha', hoyMadrid())
      .order('fecha')
      .limit(40)
    setSesiones(s.data ?? [])
    if (c.data) {
      const p = await supabase
        .from('perfiles')
        .select('id, nombre')
        .eq('rol', 'profesor')
        .eq('estado', 'activo')
        .eq('academia_id', c.data.academia_id)
        .order('nombre')
      setProfesores(p.data ?? [])
    }
  }, [id])
  useEffect(() => {
    void cargar()
  }, [cargar])

  async function cancelar(s: Sesion) {
    await supabase.rpc('cancelar_sesion', { p_sesion: s.id, p_cancelar: s.estado === 'activa' })
    await cargar()
  }
  async function sustituto(s: Sesion, p: string) {
    await supabase.rpc('asignar_sustituto', { p_sesion: s.id, p_sustituto: p || NULO })
    await cargar()
  }
  async function crearExtra(e: FormEvent) {
    e.preventDefault()
    if (!extra.fecha) {
      setError('Indica la fecha de la sesión extra.')
      return
    }
    const { error: fallo } = await supabase.rpc('crear_sesion_extra', {
      p_clase: id,
      p_fecha: extra.fecha,
      p_hora: extra.hora,
    })
    setError(fallo ? 'No se pudo crear. Quizá ya existe una sesión a esa hora.' : '')
    if (!fallo) setExtra({ fecha: '', hora: extra.hora })
    await cargar()
  }

  const dia = (f: string) => DIAS[(new Date(`${f}T00:00:00Z`).getUTCDay() + 6) % 7]

  return (
    <section className="flex max-w-2xl flex-col gap-6">
      <Link to="/clases" className="text-sm font-semibold underline underline-offset-4">
        Volver a clases
      </Link>
      <h1 className="text-3xl font-bold">Sesiones de {clase?.nombre ?? '…'}</h1>
      <form
        onSubmit={crearExtra}
        className="flex flex-col gap-3 rounded-xl bg-superficie p-4"
        noValidate
      >
        <h2 className="text-xl font-bold">Añadir sesión extra</h2>
        <div className="grid grid-cols-2 gap-3">
          <Campo
            id="fecha"
            etiqueta="Fecha"
            type="date"
            value={extra.fecha}
            error={error}
            onChange={(e) => setExtra({ ...extra, fecha: e.target.value })}
          />
          <Campo
            id="hora"
            etiqueta="Hora"
            type="time"
            value={extra.hora}
            onChange={(e) => setExtra({ ...extra, hora: e.target.value })}
          />
        </div>
        <Button type="submit" variant="primary" className="min-h-11 self-start">
          Añadir sesión
        </Button>
      </form>
      {sesiones.length === 0 ? (
        <p className="text-tinta-suave">
          No hay sesiones futuras. Crea un periodo para generarlas.
        </p>
      ) : (
        <Tabla
          columnas={['Fecha', 'Estado', 'Sustituto', '']}
          rejilla="sm:grid-cols-[minmax(0,2fr)_8rem_12rem_7rem]"
        >
          {sesiones.map((s) => (
            <Fila key={s.id}>
              <span
                className={`font-bold ${s.estado === 'cancelada' ? 'text-tinta-suave line-through' : ''}`}
              >
                {dia(s.fecha)} {s.fecha} · {s.hora.slice(0, 5)}
              </span>
              <Etiqueta tono={s.estado === 'cancelada' ? 'rojo' : 'verde'}>
                {s.estado === 'cancelada' ? 'Cancelada' : 'Activa'}
                {s.es_extra ? ' · Extra' : ''}
              </Etiqueta>
              <select
                aria-label={`Sustituto del ${s.fecha}`}
                className="campo !w-auto sm:!w-full"
                value={s.sustituto_id ?? ''}
                onChange={(e) => void sustituto(s, e.target.value)}
              >
                <option value="">Sin sustituto</option>
                {profesores.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nombre}
                  </option>
                ))}
              </select>
              <span className="sm:justify-self-end">
                <Button size="sm" variant="outline" onPress={() => void cancelar(s)}>
                  {s.estado === 'activa' ? 'Cancelar' : 'Reactivar'}
                </Button>
              </span>
            </Fila>
          ))}
        </Tabla>
      )}
    </section>
  )
}
