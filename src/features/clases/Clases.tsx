import { Fila, Tabla } from '../../ui/Tabla'
import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '@heroui/react'
import { supabase } from '../../lib/supabase/cliente'
import { DIAS, NULO } from '../../lib/supabase/rpc'
import { Campo, Seleccion } from '../../ui/Campo'
import { useAcademia } from '../../ui/useAcademia'
import { InsigniaForma } from '../../ui/InsigniaForma'
import { FORMAS, type Forma } from '../../domain/formas'
import { CalendarioClases } from './CalendarioClases'

type Clase = {
  id: string
  nombre: string
  dia: number
  hora: string
  profesor_id: string | null
  forma: Forma | null
  activa: boolean
}
type Profesor = { id: string; nombre: string }
const VACIO = { id: '', nombre: '', dia: '1', hora: '18:00', profesor: '', forma: '' }

export function Clases() {
  const { academiaId, selector } = useAcademia()
  const [clases, setClases] = useState<Clase[]>([])
  const [profesores, setProfesores] = useState<Profesor[]>([])
  const [f, setF] = useState(VACIO)
  const [error, setError] = useState('')
  const [vista, setVista] = useState<'calendario' | 'lista'>('calendario')

  const cargar = useCallback(async () => {
    if (!academiaId) return
    const [c, p] = await Promise.all([
      supabase
        .from('clases')
        .select('id, nombre, dia, hora, profesor_id, forma, activa')
        .eq('academia_id', academiaId)
        .order('dia')
        .order('hora'),
      supabase
        .from('perfiles')
        .select('id, nombre')
        .eq('rol', 'profesor')
        .eq('estado', 'activo')
        .eq('academia_id', academiaId)
        .order('nombre'),
    ])
    setClases(c.data ?? [])
    setProfesores(p.data ?? [])
  }, [academiaId])
  useEffect(() => {
    void cargar()
  }, [cargar])

  async function guardar(e: FormEvent) {
    e.preventDefault()
    if (!f.nombre.trim() || !f.profesor || !f.forma) {
      setError('Indica el nombre de la clase, su profesor titular y su forma.')
      return
    }
    const { error: fallo } = await supabase.rpc('guardar_clase', {
      p_id: f.id || NULO,
      p_academia: academiaId,
      p_nombre: f.nombre,
      p_dia: Number(f.dia),
      p_hora: f.hora,
      p_profesor: f.profesor,
      p_forma: f.forma as Forma,
    })
    if (fallo) {
      setError(
        /duplicate|unique/i.test(fallo.message)
          ? 'Ya hay una clase con ese nombre.'
          : 'No se pudo guardar la clase.',
      )
      return
    }
    setError('')
    setF(VACIO)
    await cargar()
  }

  const nombreProfesor = (id: string | null) =>
    profesores.find((p) => p.id === id)?.nombre ?? 'Sin profesor'

  return (
    <section className={`flex flex-col gap-6 ${vista === 'lista' ? 'max-w-2xl' : 'max-w-5xl'}`}>
      {selector}
      <div className="flex">
        <Button
          variant="secondary"
          onPress={() => setVista(vista === 'lista' ? 'calendario' : 'lista')}
        >
          {vista === 'lista' ? 'Ver calendario' : 'Ver como lista'}
        </Button>
      </div>
      {vista === 'calendario' ? (
        <CalendarioClases
          academiaId={academiaId}
          clases={clases}
          onEditar={(id) => {
            const c = clases.find((x) => x.id === id)
            if (!c) return
            setF({
              id: c.id,
              nombre: c.nombre,
              dia: String(c.dia),
              hora: c.hora.slice(0, 5),
              profesor: c.profesor_id ?? '',
              forma: c.forma ?? '',
            })
            setVista('lista')
          }}
        />
      ) : (
        <>
          <form
            onSubmit={guardar}
            className="flex flex-col gap-3 rounded-xl bg-superficie p-4"
            noValidate
          >
            <h2 className="text-xl font-bold">{f.id ? 'Editar clase' : 'Nueva clase'}</h2>
            <Campo
              id="nombre"
              etiqueta="Nombre"
              value={f.nombre}
              onChange={(e) => setF({ ...f, nombre: e.target.value })}
            />
            <div className="grid grid-cols-2 gap-3">
              <Seleccion
                id="dia"
                etiqueta="Día"
                value={f.dia}
                onChange={(e) => setF({ ...f, dia: e.target.value })}
              >
                {DIAS.map((d, i) => (
                  <option key={d} value={i + 1}>
                    {d}
                  </option>
                ))}
              </Seleccion>
              <Campo
                id="hora"
                etiqueta="Hora"
                type="time"
                value={f.hora}
                onChange={(e) => setF({ ...f, hora: e.target.value })}
              />
            </div>
            <Seleccion
              id="profesor"
              etiqueta="Profesor titular"
              value={f.profesor}
              error={error}
              onChange={(e) => setF({ ...f, profesor: e.target.value })}
            >
              <option value="">Elige un profesor</option>
              {profesores.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nombre}
                </option>
              ))}
            </Seleccion>
            <Seleccion
              id="forma"
              etiqueta="Forma"
              value={f.forma}
              onChange={(e) => setF({ ...f, forma: e.target.value })}
            >
              <option value="">Elige una forma</option>
              {FORMAS.map((x) => (
                <option key={x} value={x}>
                  {x}
                </option>
              ))}
            </Seleccion>
            {profesores.length === 0 ? (
              <p className="text-sm text-tinta-suave">
                Aún no hay profesores activos en esta academia.
              </p>
            ) : null}
            <div className="flex gap-2">
              <Button type="submit" variant="primary" className="min-h-11">
                Guardar clase
              </Button>
              {f.id ? (
                <Button variant="ghost" onPress={() => setF(VACIO)}>
                  Cancelar
                </Button>
              ) : null}
            </div>
          </form>
          {clases.length === 0 ? (
            <p className="text-tinta-suave">Esta academia aún no tiene clases.</p>
          ) : (
            <Tabla
              columnas={['Clase', 'Forma', 'Horario', 'Profesor', '']}
              rejilla="sm:grid-cols-[minmax(0,2fr)_5rem_1fr_1fr_11rem]"
            >
              {clases.map((c) => (
                <Fila key={c.id}>
                  <span className="truncate font-bold">{c.nombre}</span>
                  {c.forma ? (
                    <InsigniaForma forma={c.forma} />
                  ) : (
                    <span className="text-sm text-tinta-suave">Sin forma</span>
                  )}
                  <span className="text-sm">
                    {DIAS[c.dia - 1]} {c.hora.slice(0, 5)}
                  </span>
                  <span className="truncate text-sm text-tinta-suave">
                    {nombreProfesor(c.profesor_id)}
                  </span>
                  <span className="flex items-center gap-3 sm:justify-self-end">
                    <Button
                      size="sm"
                      variant="outline"
                      onPress={() =>
                        setF({
                          id: c.id,
                          nombre: c.nombre,
                          dia: String(c.dia),
                          hora: c.hora.slice(0, 5),
                          profesor: c.profesor_id ?? '',
                          forma: c.forma ?? '',
                        })
                      }
                    >
                      Editar
                    </Button>
                    <Link
                      to={`/clases/${c.id}`}
                      className="text-sm font-bold text-acento hover:underline"
                    >
                      Sesiones
                    </Link>
                  </span>
                </Fila>
              ))}
            </Tabla>
          )}
        </>
      )}
    </section>
  )
}
