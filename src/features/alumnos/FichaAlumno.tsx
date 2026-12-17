import { useEffect, useState, type ReactNode } from 'react'
import { Button } from '@heroui/react'
import { resumenAlumno, type ResumenAlumno } from '../../domain/dashboard'
import type { Periodo } from '../../domain/sesiones'
import { supabase } from '../../lib/supabase/cliente'
import { DIAS } from '../../lib/supabase/rpc'
import type { Nivel } from '../../lib/niveles/useNiveles'
import { NivelAlumno } from '../../ui/InsigniaForma'
import { AjusteNivel } from '../niveles/AjusteNivel'
import { DetalleAlumno } from '../dashboard/DetalleAlumno'
import { cargarSeguimiento } from '../seguimiento/seguimiento'

type Clase = { id: string; nombre: string; dia: number; hora: string }
type Datos = { correo: string; telefono: string; nacimiento: string; estado: string }
type Tutor = { nombre: string; contacto: string; consentimiento: boolean }

export type PropsFicha = {
  alumno: { id: string; nombre: string }
  /** Formas y rango; sin él (cuenta no activa) no se puede ajustar. */
  nivel?: Nivel
  /** Clases activas de la academia del alumno. */
  clases: Clase[]
  /** Matrículas abiertas de este alumno. */
  matriculas: { clase_id: string }[]
  periodoId: string
  ajustes?: { ludosport_plus: boolean; federado: boolean }
  esRector: boolean
  academias: { id: string; nombre: string }[]
  academiaActualId: string
  /** Se llama tras cualquier cambio, para que la lista vuelva a cargarse. */
  onCambio: () => void
  onNivelCambiado: () => void
}

function Seccion({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h3 className="text-sm font-bold uppercase tracking-wide text-tinta-suave">{titulo}</h3>
      {children}
    </section>
  )
}

/**
 * Ficha única del alumno (spec 010, R6): datos, nivel, clases y suscripción, Ludosport+ y federado,
 * asistencia y recuperaciones, y baja. La abre el Dean (su academia) o el Rector.
 */
export function FichaAlumno({
  alumno,
  nivel,
  clases,
  matriculas,
  periodoId,
  ajustes,
  esRector,
  academias,
  academiaActualId,
  onCambio,
  onNivelCambiado,
}: PropsFicha) {
  const [datos, setDatos] = useState<Datos | null>(null)
  const [tutor, setTutor] = useState<Tutor | null>(null)
  const [ajustandoNivel, setAjustandoNivel] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    void (async () => {
      const [d, t] = await Promise.all([
        supabase
          .from('perfiles')
          .select('correo, telefono, nacimiento, estado')
          .eq('id', alumno.id)
          .maybeSingle(),
        supabase
          .from('tutores')
          .select('nombre, contacto, consentimiento')
          .eq('alumno_id', alumno.id)
          .maybeSingle(),
      ])
      setDatos(d.data)
      setTutor(t.data)
    })()
  }, [alumno.id])

  async function ejecutar(accion: PromiseLike<{ error: { message: string } | null }>) {
    const { error: fallo } = await accion
    setError(fallo ? 'No se pudo completar la acción.' : '')
    if (!fallo) onCambio()
  }

  const libres = clases.filter((c) => !matriculas.some((m) => m.clase_id === c.id))

  return (
    <div className="flex flex-col gap-5 border-t border-linea bg-papel/40 px-5 py-4">
      {error ? (
        <p role="alert" className="font-semibold text-error">
          {error}
        </p>
      ) : null}

      <Seccion titulo="Datos personales">
        {datos ? (
          <dl className="grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
            <Dato etiqueta="Correo" valor={datos.correo} />
            <Dato etiqueta="Teléfono" valor={datos.telefono || 'Sin teléfono'} />
            <Dato etiqueta="Nacimiento" valor={datos.nacimiento} />
            {tutor ? (
              <Dato
                etiqueta="Tutor"
                valor={`${tutor.nombre} · ${tutor.contacto}${tutor.consentimiento ? ' · con consentimiento' : ''}`}
              />
            ) : null}
          </dl>
        ) : (
          <p className="text-sm text-tinta-suave">Cargando…</p>
        )}
      </Seccion>

      {nivel ? (
        <Seccion titulo="Nivel">
          <div className="flex flex-wrap items-center gap-3">
            <NivelAlumno formas={nivel.formas} rango={nivel.rango} />
            <Button size="sm" variant="outline" onPress={() => setAjustandoNivel((a) => !a)}>
              Ajustar nivel
            </Button>
          </div>
          {ajustandoNivel ? (
            <AjusteNivel
              alumno={{ alumno_id: alumno.id, ...nivel }}
              onGuardado={() => {
                setAjustandoNivel(false)
                onNivelCambiado()
              }}
            />
          ) : null}
        </Seccion>
      ) : null}

      <Seccion titulo="Clases y suscripción">
        <p className="text-sm text-tinta-suave">
          Suscripción: {matriculas.length} {matriculas.length === 1 ? 'clase' : 'clases'} por semana
        </p>
        <ul className="flex flex-wrap gap-2">
          {matriculas.map((m) => {
            const c = clases.find((x) => x.id === m.clase_id)
            return (
              <li
                key={m.clase_id}
                className="flex items-center gap-1 rounded-full bg-superficie py-1 pl-3 pr-1 text-sm"
              >
                {c ? `${c.nombre} · ${DIAS[c.dia - 1]} ${c.hora.slice(0, 5)}` : 'Clase'}
                <button
                  type="button"
                  aria-label={`Quitar de ${c?.nombre ?? 'la clase'}`}
                  className="rounded-full px-2 py-1 font-bold hover:bg-papel"
                  onClick={() =>
                    void ejecutar(
                      supabase.rpc('desmatricular', { p_alumno: alumno.id, p_clase: m.clase_id }),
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
            aria-label={`Matricular a ${alumno.nombre}`}
            className="campo max-w-xs"
            value=""
            onChange={(e) =>
              e.target.value &&
              void ejecutar(
                supabase.rpc('matricular', { p_alumno: alumno.id, p_clase: e.target.value }),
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
                  checked={ajustes?.[campo] ?? false}
                  onChange={(e) =>
                    void ejecutar(
                      supabase.rpc('establecer_alumno_periodo', {
                        p_alumno: alumno.id,
                        p_periodo: periodoId,
                        p_ludosport_plus:
                          campo === 'ludosport_plus'
                            ? e.target.checked
                            : (ajustes?.ludosport_plus ?? false),
                        p_federado:
                          campo === 'federado' ? e.target.checked : (ajustes?.federado ?? false),
                      }),
                    )
                  }
                />
                {campo === 'ludosport_plus' ? 'Ludosport+ pagado' : 'Federado'}
              </label>
            ))}
          </div>
        ) : (
          <p className="rounded-lg bg-superficie p-3 text-sm">
            No hay un periodo en curso: Ludosport+ y federado se podrán marcar cuando exista.
          </p>
        )}
        {esRector ? (
          <select
            aria-label={`Cambiar de academia a ${alumno.nombre}`}
            className="campo max-w-xs"
            value=""
            onChange={(e) =>
              e.target.value &&
              void ejecutar(
                supabase.rpc('cambiar_academia_alumno', {
                  p_alumno: alumno.id,
                  p_academia: e.target.value,
                }),
              )
            }
          >
            <option value="">Cambiar de academia…</option>
            {academias
              .filter((a) => a.id !== academiaActualId)
              .map((a) => (
                <option key={a.id} value={a.id}>
                  {a.nombre}
                </option>
              ))}
          </select>
        ) : null}
      </Seccion>

      {periodoId ? (
        <Seccion titulo="Asistencia y recuperaciones">
          <Asistencia alumno={alumno} periodoId={periodoId} onCambio={onCambio} />
        </Seccion>
      ) : null}

      <div>
        <Button
          size="sm"
          variant="outline"
          onPress={() => void ejecutar(supabase.rpc('baja_alumno', { p_alumno: alumno.id }))}
        >
          Dar de baja
        </Button>
      </div>
    </div>
  )
}

function Dato({ etiqueta, valor }: { etiqueta: string; valor: string }) {
  return (
    <div className="flex items-baseline gap-2">
      <dt className="text-tinta-suave">{etiqueta}:</dt>
      <dd className="min-w-0 break-words font-semibold">{valor}</dd>
    </div>
  )
}

/** Asistencia del periodo: el mismo detalle que el dashboard, calculado para este alumno. */
function Asistencia({
  alumno,
  periodoId,
  onCambio,
}: {
  alumno: { id: string; nombre: string }
  periodoId: string
  onCambio: () => void
}) {
  const [resumen, setResumen] = useState<ResumenAlumno | null>(null)
  const [version, setVersion] = useState(0)

  useEffect(() => {
    let vigente = true
    void (async () => {
      const [p, seg] = await Promise.all([
        supabase
          .from('periodos')
          .select('id, nombre, inicio, fin')
          .eq('id', periodoId)
          .maybeSingle(),
        cargarSeguimiento(alumno.id, periodoId),
      ])
      if (!vigente || !p.data) return
      const periodo: Periodo = p.data
      setResumen(
        resumenAlumno({
          periodo,
          periodoId,
          matriculas: seg.matriculas,
          asistencias: seg.asistencias,
          movimientos: seg.movimientos,
        }),
      )
    })()
    return () => {
      vigente = false
    }
  }, [alumno.id, periodoId, version])

  if (!resumen) return <p className="text-sm text-tinta-suave">Cargando…</p>
  return (
    <div className="overflow-hidden rounded-xl border border-linea bg-superficie">
      <DetalleAlumno
        alumno={alumno}
        resumen={resumen}
        periodoId={periodoId}
        rango={{}}
        onCambio={() => {
          setVersion((v) => v + 1)
          onCambio()
        }}
      />
    </div>
  )
}
