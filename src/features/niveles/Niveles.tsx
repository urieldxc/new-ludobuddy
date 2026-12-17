import { Fragment, useCallback, useEffect, useState } from 'react'
import { Button } from '@heroui/react'
import {
  ascensosPosibles,
  conjuntoFormasValido,
  FORMAS,
  RANGO_ETIQUETA,
  RANGOS,
  siguienteRango,
  type Forma,
  type Rango,
} from '../../domain/formas'
import { useAuth } from '../../lib/auth/contexto'
import { supabase } from '../../lib/supabase/cliente'
import { Seleccion } from '../../ui/Campo'
import { Avatar } from '../../ui/Avatar'
import { InsigniaForma, NivelAlumno } from '../../ui/InsigniaForma'
import { Etiqueta, Fila, Tabla } from '../../ui/Tabla'

type Alumno = { alumno_id: string; nombre: string; rango: Rango; formas: Forma[] }
type Ascenso = {
  id: string
  alumno_id: string
  alumno_nombre: string
  tipo: string
  forma: Forma | null
  rango: Rango | null
  propuesto_nombre: string
  estado: 'pendiente' | 'aprobada' | 'rechazada' | 'cancelada'
  motivo: string | null
}

export function textoError(mensaje: string): string {
  if (/ASCENSO_PENDIENTE/.test(mensaje)) return 'Ya hay una propuesta pendiente de eso.'
  if (/ASCENSO_INVALIDO/.test(mensaje)) return 'Ese ascenso no es válido para el nivel actual.'
  if (/ASCENSO_RESUELTO/.test(mensaje)) return 'Esa propuesta ya no está pendiente.'
  if (/CUENTA_NO_ACTIVA/.test(mensaje)) return 'La cuenta del alumno no está activa.'
  return 'No se pudo completar la acción.'
}

const TEXTO_ESTADO = {
  pendiente: 'Pendiente',
  aprobada: 'Aprobada',
  rechazada: 'Rechazada',
  cancelada: 'Cancelada',
} as const
const TONO_ESTADO = {
  pendiente: 'ambar',
  aprobada: 'verde',
  rechazada: 'rojo',
  cancelada: 'gris',
} as const

function Propuesto({ a }: { a: Ascenso }) {
  return a.forma ? (
    <span className="flex items-center gap-2 text-sm">
      Forma <InsigniaForma forma={a.forma} />
    </span>
  ) : (
    <span className="text-sm">Rango {a.rango ? RANGO_ETIQUETA[a.rango] : ''}</span>
  )
}

/** Niveles de los alumnos y sus ascensos: el profesor propone; el Dean y el Rector aprueban y ajustan. */
export function Niveles() {
  const { perfil } = useAuth()
  const gestiona = perfil?.rol === 'dean' || perfil?.rol === 'rector'
  const [alumnos, setAlumnos] = useState<Alumno[] | null>(null)
  const [ascensos, setAscensos] = useState<Ascenso[]>([])
  const [error, setError] = useState('')
  const [abierto, setAbierto] = useState<string | null>(null)

  const cargar = useCallback(async () => {
    const [n, a] = await Promise.all([
      supabase.rpc('niveles_visibles'),
      supabase.rpc('ascensos_visibles'),
    ])
    if (n.error || a.error) {
      setError('No se pudieron cargar los niveles.')
      return
    }
    setAlumnos((n.data ?? []) as Alumno[])
    setAscensos((a.data ?? []) as Ascenso[])
  }, [])
  useEffect(() => {
    void cargar()
  }, [cargar])

  async function ejecutar(accion: PromiseLike<{ error: { message: string } | null }>) {
    setError('')
    const { error: fallo } = await accion
    if (fallo) {
      setError(textoError(fallo.message))
      return false
    }
    setAbierto(null)
    await cargar()
    return true
  }

  const pendientes = ascensos.filter((a) => a.estado === 'pendiente')
  const resueltas = ascensos.filter((a) => a.estado !== 'pendiente').slice(0, 10)

  return (
    <section className="flex max-w-3xl flex-col gap-6">
      <h1 className="text-3xl font-bold">Mis alumnos</h1>
      <p className="text-tinta-suave">
        {gestiona
          ? 'Aprueba los exámenes que proponen los profesores o ajusta el nivel de un alumno.'
          : 'Propón el ascenso de un alumno de tus clases que ha aprobado un examen. Lo aprueba el Dean o el Rector.'}
      </p>
      {error ? (
        <p role="alert" className="font-semibold text-error">
          {error}
        </p>
      ) : null}

      <div className="flex flex-col gap-3">
        <h2 className="text-xl font-bold">{gestiona ? 'Ascensos pendientes' : 'Mis propuestas'}</h2>
        {pendientes.length === 0 ? (
          <p className="text-tinta-suave">No hay propuestas pendientes.</p>
        ) : (
          <Tabla
            columnas={['Alumno', 'Examen aprobado', 'Propuesto por', '']}
            rejilla="sm:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,1fr)_14rem]"
          >
            {pendientes.map((a) => (
              <Pendiente
                key={a.id}
                a={a}
                gestiona={gestiona}
                onAprobar={() => ejecutar(supabase.rpc('aprobar_ascenso', { p_id: a.id }))}
                onRechazar={(motivo) =>
                  ejecutar(supabase.rpc('rechazar_ascenso', { p_id: a.id, p_motivo: motivo }))
                }
                onCancelar={() => ejecutar(supabase.rpc('cancelar_ascenso', { p_id: a.id }))}
              />
            ))}
          </Tabla>
        )}
        {resueltas.length > 0 ? (
          <details className="text-sm">
            <summary className="cursor-pointer font-semibold">Últimas resueltas</summary>
            <ul className="mt-2 flex flex-col gap-2">
              {resueltas.map((a) => (
                <li key={a.id} className="flex flex-wrap items-center gap-3">
                  <span className="font-semibold">{a.alumno_nombre}</span>
                  <Propuesto a={a} />
                  <Etiqueta tono={TONO_ESTADO[a.estado]}>{TEXTO_ESTADO[a.estado]}</Etiqueta>
                  {a.motivo ? <span className="text-tinta-suave">Motivo: {a.motivo}</span> : null}
                </li>
              ))}
            </ul>
          </details>
        ) : null}
      </div>

      <div className="flex flex-col gap-3">
        <h2 className="text-xl font-bold">Alumnos</h2>
        {alumnos && alumnos.length === 0 ? (
          <p className="text-tinta-suave">No hay alumnos que mostrar.</p>
        ) : null}
        {alumnos && alumnos.length > 0 ? (
          <Tabla
            columnas={['Alumno', 'Nivel', '']}
            rejilla="sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)_9rem]"
          >
            {alumnos.map((al) => (
              <Fragment key={al.alumno_id}>
                <Fila>
                  <span className="flex min-w-0 items-center gap-3">
                    <Avatar nombre={al.nombre} rol="alumno" className="size-9" />
                    <span className="truncate font-bold">{al.nombre}</span>
                  </span>
                  <NivelAlumno formas={al.formas} rango={al.rango} />
                  <Button
                    size="sm"
                    variant="outline"
                    className="sm:justify-self-end"
                    onPress={() => setAbierto(abierto === al.alumno_id ? null : al.alumno_id)}
                  >
                    {gestiona ? 'Ajustar' : 'Proponer'}
                  </Button>
                </Fila>
                {abierto === al.alumno_id ? (
                  gestiona ? (
                    <Ajuste
                      alumno={al}
                      onGuardar={(formas, rango) =>
                        ejecutar(
                          supabase.rpc('ajustar_nivel', {
                            p_alumno: al.alumno_id,
                            p_formas: formas,
                            p_rango: rango,
                          }),
                        )
                      }
                    />
                  ) : (
                    <Propuesta
                      alumno={al}
                      onEnviar={(valor) =>
                        ejecutar(
                          supabase.rpc('proponer_ascenso', {
                            p_alumno: al.alumno_id,
                            p_tipo: valor.startsWith('rango:') ? 'rango' : 'forma',
                            p_forma: valor.startsWith('forma:')
                              ? (valor.slice(6) as Forma)
                              : undefined,
                            p_rango: valor.startsWith('rango:')
                              ? (valor.slice(6) as Rango)
                              : undefined,
                          }),
                        )
                      }
                    />
                  )
                ) : null}
              </Fragment>
            ))}
          </Tabla>
        ) : null}
      </div>
    </section>
  )
}

function Pendiente({
  a,
  gestiona,
  onAprobar,
  onRechazar,
  onCancelar,
}: {
  a: Ascenso
  gestiona: boolean
  onAprobar: () => void
  onRechazar: (motivo: string) => void
  onCancelar: () => void
}) {
  const [rechazando, setRechazando] = useState(false)
  const [motivo, setMotivo] = useState('')
  return (
    <Fila>
      <span className="truncate font-bold">{a.alumno_nombre}</span>
      <Propuesto a={a} />
      <span className="truncate text-sm text-tinta-suave">{a.propuesto_nombre}</span>
      {gestiona ? (
        <div className="flex flex-col gap-2 sm:justify-self-end">
          {rechazando ? (
            <>
              <label className="flex flex-col gap-1 text-sm font-semibold">
                Motivo (opcional)
                <input
                  className="campo"
                  value={motivo}
                  onChange={(e) => setMotivo(e.target.value)}
                />
              </label>
              <div className="flex gap-2">
                <Button size="sm" variant="danger" onPress={() => onRechazar(motivo)}>
                  Confirmar rechazo
                </Button>
                <Button size="sm" variant="ghost" onPress={() => setRechazando(false)}>
                  Volver
                </Button>
              </div>
            </>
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
        </div>
      ) : (
        <Button size="sm" variant="outline" className="sm:justify-self-end" onPress={onCancelar}>
          Cancelar propuesta
        </Button>
      )}
    </Fila>
  )
}

function Propuesta({ alumno, onEnviar }: { alumno: Alumno; onEnviar: (valor: string) => void }) {
  const siguiente = siguienteRango(alumno.rango)
  const opciones = [
    ...ascensosPosibles(alumno.formas).map((f) => ({ valor: `forma:${f}`, texto: `Forma ${f}` })),
    ...(siguiente
      ? [{ valor: `rango:${siguiente}`, texto: `Rango ${RANGO_ETIQUETA[siguiente]}` }]
      : []),
  ]
  const [valor, setValor] = useState('')
  return (
    <li className="flex flex-col gap-3 border-t border-linea bg-papel/40 px-5 py-4">
      {opciones.length === 0 ? (
        <p className="text-tinta-suave">Este alumno no tiene más ascensos posibles.</p>
      ) : (
        <>
          <Seleccion
            id={`examen-${alumno.alumno_id}`}
            etiqueta={`Examen aprobado por ${alumno.nombre}`}
            value={valor}
            onChange={(e) => setValor(e.target.value)}
          >
            <option value="">Elige qué ha aprobado</option>
            {opciones.map((o) => (
              <option key={o.valor} value={o.valor}>
                {o.texto}
              </option>
            ))}
          </Seleccion>
          <div>
            <Button variant="primary" isDisabled={!valor} onPress={() => onEnviar(valor)}>
              Enviar a aprobación
            </Button>
          </div>
        </>
      )}
    </li>
  )
}

function Ajuste({
  alumno,
  onGuardar,
}: {
  alumno: Alumno
  onGuardar: (formas: Forma[], rango: Rango) => void
}) {
  const [formas, setFormas] = useState<Forma[]>(alumno.formas)
  const [rango, setRango] = useState<Rango>(alumno.rango)
  const valido = conjuntoFormasValido(formas)
  const alternar = (f: Forma) =>
    setFormas((fs) => (fs.includes(f) ? fs.filter((x) => x !== f) : [...fs, f]))
  return (
    <li className="flex flex-col gap-3 border-t border-linea bg-papel/40 px-5 py-4">
      <fieldset className="flex flex-col gap-2">
        <legend className="text-sm font-semibold">Formas que cursa</legend>
        <div className="flex flex-wrap gap-x-4 gap-y-2">
          {FORMAS.map((f) => (
            <label key={f} className="flex items-center gap-1.5 text-sm">
              <input type="checkbox" checked={formas.includes(f)} onChange={() => alternar(f)} />
              {f}
            </label>
          ))}
        </div>
      </fieldset>
      <Seleccion
        id={`rango-${alumno.alumno_id}`}
        etiqueta="Rango"
        value={rango}
        onChange={(e) => setRango(e.target.value as Rango)}
      >
        {RANGOS.map((r) => (
          <option key={r} value={r}>
            {RANGO_ETIQUETA[r]}
          </option>
        ))}
      </Seleccion>
      {!valido ? (
        <p className="text-sm text-error">
          Una forma básica sola, o sable largo avanzado con como mucho una forma por arma.
        </p>
      ) : null}
      <div>
        <Button variant="primary" isDisabled={!valido} onPress={() => onGuardar(formas, rango)}>
          Guardar ajuste
        </Button>
      </div>
    </li>
  )
}
