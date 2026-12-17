import { useCallback, useEffect, useState } from 'react'
import { Button } from '@heroui/react'
import { supabase } from '../../lib/supabase/cliente'
import { useAuth } from '../../lib/auth/contexto'
import { DIAS, hoyMadrid } from '../../lib/supabase/rpc'
import { Avatar } from '../../ui/Avatar'
import { useAcademia } from '../../ui/useAcademia'
import { CargaCsv } from './CargaCsv'
import { NivelAlumno } from '../../ui/InsigniaForma'
import { useNiveles } from '../../lib/niveles/useNiveles'
import { AjusteNivel } from '../niveles/AjusteNivel'

type Alumno = { id: string; nombre: string }
type Clase = { id: string; nombre: string; dia: number; hora: string }
type Matricula = { alumno_id: string; clase_id: string }
type Ajustes = { alumno_id: string; ludosport_plus: boolean; federado: boolean }

export function Alumnos() {
  const { perfil } = useAuth()
  const { academiaId, selector } = useAcademia()
  const [alumnos, setAlumnos] = useState<Alumno[]>([])
  const [clases, setClases] = useState<Clase[]>([])
  const [matriculas, setMatriculas] = useState<Matricula[]>([])
  const [ajustes, setAjustes] = useState<Ajustes[]>([])
  const [periodoId, setPeriodoId] = useState('')
  const [academias, setAcademias] = useState<{ id: string; nombre: string }[]>([])
  const [error, setError] = useState('')
  const { niveles, recargar: recargarNiveles } = useNiveles()
  const [ajustando, setAjustando] = useState<string | null>(null)

  const cargar = useCallback(async () => {
    if (!academiaId) return
    const hoy = hoyMadrid()
    const [a, c, p] = await Promise.all([
      supabase
        .from('perfiles')
        .select('id, nombre')
        .eq('rol', 'alumno')
        .eq('estado', 'activo')
        .eq('academia_id', academiaId)
        .order('nombre'),
      supabase
        .from('clases')
        .select('id, nombre, dia, hora')
        .eq('academia_id', academiaId)
        .eq('activa', true)
        .order('dia')
        .order('hora'),
      supabase.from('periodos').select('id').lte('inicio', hoy).gte('fin', hoy).maybeSingle(),
    ])
    const alumnosLista = a.data ?? []
    setAlumnos(alumnosLista)
    setClases(c.data ?? [])
    setPeriodoId(p.data?.id ?? '')
    const ids = alumnosLista.map((x) => x.id)
    if (ids.length) {
      const [m, aj] = await Promise.all([
        supabase
          .from('matriculas')
          .select('alumno_id, clase_id')
          .in('alumno_id', ids)
          .is('hasta', null),
        p.data
          ? supabase
              .from('alumno_periodo')
              .select('alumno_id, ludosport_plus, federado')
              .eq('periodo_id', p.data.id)
              .in('alumno_id', ids)
          : Promise.resolve({ data: [] as Ajustes[] }),
      ])
      setMatriculas(m.data ?? [])
      setAjustes(aj.data ?? [])
    } else {
      setMatriculas([])
      setAjustes([])
    }
    if (perfil?.rol === 'rector') {
      const ac = await supabase
        .from('academias')
        .select('id, nombre')
        .eq('activa', true)
        .order('nombre')
      setAcademias(ac.data ?? [])
    }
  }, [academiaId, perfil?.rol])
  useEffect(() => {
    void cargar()
  }, [cargar])

  async function ejecutar(accion: PromiseLike<{ error: { message: string } | null }>) {
    const { error: fallo } = await accion
    setError(fallo ? 'No se pudo completar la acción.' : '')
    await cargar()
  }

  return (
    <section className="flex max-w-4xl flex-col gap-6">
      {selector}
      {academiaId ? (
        <CargaCsv
          academiaId={academiaId}
          clases={clases.map((c) => c.nombre)}
          onImportado={() => void cargar()}
        />
      ) : null}
      {error ? (
        <p role="alert" className="font-semibold text-error">
          {error}
        </p>
      ) : null}
      {!periodoId ? (
        <p className="rounded-lg bg-superficie p-3 text-sm">
          No hay un periodo en curso: Ludosport+ y federado se podrán marcar cuando exista.
        </p>
      ) : null}
      {alumnos.length === 0 ? (
        <p className="text-tinta-suave">No hay alumnos activos en esta academia.</p>
      ) : (
        <ul className="divide-y divide-linea overflow-hidden rounded-2xl border border-linea bg-superficie">
          {alumnos.map((al) => {
            const suyas = matriculas.filter((m) => m.alumno_id === al.id)
            const libres = clases.filter((c) => !suyas.some((m) => m.clase_id === c.id))
            const aj = ajustes.find((x) => x.alumno_id === al.id)
            return (
              <li key={al.id} className="flex flex-col gap-3 px-5 py-4">
                <div className="flex items-center gap-3">
                  <Avatar nombre={al.nombre} rol="alumno" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{al.nombre}</p>
                    {niveles.get(al.id) ? (
                      <div className="my-1">
                        <NivelAlumno {...niveles.get(al.id)!} />
                      </div>
                    ) : null}
                    <p className="text-sm text-tinta-suave">
                      Suscripción: {suyas.length} {suyas.length === 1 ? 'clase' : 'clases'} por
                      semana
                    </p>
                  </div>
                  {niveles.get(al.id) ? (
                    <Button
                      size="sm"
                      variant="outline"
                      onPress={() => setAjustando(ajustando === al.id ? null : al.id)}
                    >
                      Ajustar nivel
                    </Button>
                  ) : null}
                  <Button
                    size="sm"
                    variant="outline"
                    onPress={() => void ejecutar(supabase.rpc('baja_alumno', { p_alumno: al.id }))}
                  >
                    Dar de baja
                  </Button>
                </div>
                {ajustando === al.id && niveles.get(al.id) ? (
                  <AjusteNivel
                    alumno={{ alumno_id: al.id, ...niveles.get(al.id)! }}
                    onGuardado={() => {
                      setAjustando(null)
                      recargarNiveles()
                    }}
                  />
                ) : null}
                <ul className="flex flex-wrap gap-2">
                  {suyas.map((m) => {
                    const c = clases.find((x) => x.id === m.clase_id)
                    return (
                      <li
                        key={m.clase_id}
                        className="flex items-center gap-1 rounded-full bg-papel py-1 pl-3 pr-1 text-sm"
                      >
                        {c ? `${c.nombre} · ${DIAS[c.dia - 1]} ${c.hora.slice(0, 5)}` : 'Clase'}
                        <button
                          type="button"
                          aria-label={`Quitar de ${c?.nombre ?? 'la clase'}`}
                          className="rounded-full px-2 py-1 font-bold hover:bg-superficie"
                          onClick={() =>
                            void ejecutar(
                              supabase.rpc('desmatricular', {
                                p_alumno: al.id,
                                p_clase: m.clase_id,
                              }),
                            )
                          }
                        >
                          ×
                        </button>
                      </li>
                    )
                  })}
                </ul>
                {libres.length > 0 ? (
                  <select
                    aria-label={`Matricular a ${al.nombre}`}
                    className="campo max-w-xs"
                    value=""
                    onChange={(e) =>
                      e.target.value &&
                      void ejecutar(
                        supabase.rpc('matricular', { p_alumno: al.id, p_clase: e.target.value }),
                      )
                    }
                  >
                    <option value="">Matricular en una clase…</option>
                    {libres.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nombre} · {DIAS[c.dia - 1]} {c.hora.slice(0, 5)}
                      </option>
                    ))}
                  </select>
                ) : null}
                {periodoId ? (
                  <div className="flex flex-wrap gap-5 text-sm">
                    {(['ludosport_plus', 'federado'] as const).map((campo) => (
                      <label key={campo} className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          className="size-5"
                          checked={aj?.[campo] ?? false}
                          onChange={(e) =>
                            void ejecutar(
                              supabase.rpc('establecer_alumno_periodo', {
                                p_alumno: al.id,
                                p_periodo: periodoId,
                                p_ludosport_plus:
                                  campo === 'ludosport_plus'
                                    ? e.target.checked
                                    : (aj?.ludosport_plus ?? false),
                                p_federado:
                                  campo === 'federado' ? e.target.checked : (aj?.federado ?? false),
                              }),
                            )
                          }
                        />
                        {campo === 'ludosport_plus' ? 'Ludosport+ pagado' : 'Federado'}
                      </label>
                    ))}
                  </div>
                ) : null}
                {perfil?.rol === 'rector' ? (
                  <select
                    aria-label={`Cambiar de academia a ${al.nombre}`}
                    className="campo max-w-xs"
                    value=""
                    onChange={(e) =>
                      e.target.value &&
                      void ejecutar(
                        supabase.rpc('cambiar_academia_alumno', {
                          p_alumno: al.id,
                          p_academia: e.target.value,
                        }),
                      )
                    }
                  >
                    <option value="">Cambiar de academia…</option>
                    {academias
                      .filter((a) => a.id !== academiaId)
                      .map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.nombre}
                        </option>
                      ))}
                  </select>
                ) : null}
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
