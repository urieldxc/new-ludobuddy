import { Fragment, useState } from 'react'
import { Button } from '@heroui/react'
import {
  ascensosPosibles,
  RANGO_ETIQUETA,
  siguienteRango,
  type Forma,
  type Rango,
} from '../../domain/formas'
import { supabase } from '../../lib/supabase/cliente'
import { Avatar } from '../../ui/Avatar'
import { Seleccion } from '../../ui/Campo'
import { NivelAlumno } from '../../ui/InsigniaForma'
import { Fila, Tabla } from '../../ui/Tabla'
import { useNiveles, type Nivel } from '../../lib/niveles/useNiveles'
import { useAscensos } from './ascensos'
import { Propuesto, Resueltas } from './TextoAscenso'

/** Alumnos de las clases del profesor: solo nombre y nivel, y proponer un ascenso tras un examen. */
export function MisAlumnos() {
  const { niveles } = useNiveles()
  const { ascensos, error, ejecutar } = useAscensos()
  const [abierto, setAbierto] = useState<string | null>(null)
  const alumnos = [...niveles.entries()]
    .map(([id, n]) => ({ id, ...n }))
    .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))
  const pendientes = (ascensos ?? []).filter((a) => a.estado === 'pendiente')
  const resueltas = (ascensos ?? []).filter((a) => a.estado !== 'pendiente').slice(0, 10)

  return (
    <section className="flex max-w-3xl flex-col gap-6">
      <h1 className="text-3xl font-bold">Mis alumnos</h1>
      <p className="text-tinta-suave">
        Propón el ascenso de un alumno de tus clases que ha aprobado un examen. Lo aprueba el Dean o
        el Rector.
      </p>
      {error ? (
        <p role="alert" className="font-semibold text-error">
          {error}
        </p>
      ) : null}

      <div className="flex flex-col gap-3">
        <h2 className="text-xl font-bold">Mis propuestas</h2>
        {ascensos && pendientes.length === 0 ? (
          <p className="text-tinta-suave">No hay propuestas pendientes.</p>
        ) : null}
        {pendientes.length > 0 ? (
          <Tabla
            columnas={['Alumno', 'Examen aprobado', '']}
            rejilla="sm:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_11rem]"
          >
            {pendientes.map((a) => (
              <Fila key={a.id}>
                <span className="truncate font-bold">{a.alumno_nombre}</span>
                <Propuesto a={a} />
                <Button
                  size="sm"
                  variant="outline"
                  className="sm:justify-self-end"
                  onPress={() => void ejecutar(supabase.rpc('cancelar_ascenso', { p_id: a.id }))}
                >
                  Cancelar propuesta
                </Button>
              </Fila>
            ))}
          </Tabla>
        ) : null}
        <Resueltas ascensos={resueltas} />
      </div>

      <div className="flex flex-col gap-3">
        <h2 className="text-xl font-bold">Alumnos</h2>
        {alumnos.length === 0 ? (
          <p className="text-tinta-suave">No hay alumnos matriculados en tus clases.</p>
        ) : (
          <Tabla
            columnas={['Alumno', 'Nivel', '']}
            rejilla="sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)_9rem]"
          >
            {alumnos.map((al) => (
              <Fragment key={al.id}>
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
                    onPress={() => setAbierto(abierto === al.id ? null : al.id)}
                  >
                    Proponer
                  </Button>
                </Fila>
                {abierto === al.id ? (
                  <li className="border-t border-linea bg-papel/40 px-5 py-4">
                    <Propuesta
                      id={al.id}
                      nombre={al.nombre}
                      nivel={al}
                      onEnviar={async (valor) => {
                        const ok = await ejecutar(
                          supabase.rpc('proponer_ascenso', {
                            p_alumno: al.id,
                            p_tipo: valor.startsWith('rango:') ? 'rango' : 'forma',
                            p_forma: valor.startsWith('forma:')
                              ? (valor.slice(6) as Forma)
                              : undefined,
                            p_rango: valor.startsWith('rango:')
                              ? (valor.slice(6) as Rango)
                              : undefined,
                          }),
                        )
                        if (ok) setAbierto(null)
                      }}
                    />
                  </li>
                ) : null}
              </Fragment>
            ))}
          </Tabla>
        )}
      </div>
    </section>
  )
}

function Propuesta({
  id,
  nombre,
  nivel,
  onEnviar,
}: {
  id: string
  nombre: string
  nivel: Nivel
  onEnviar: (valor: string) => void
}) {
  const siguiente = siguienteRango(nivel.rango)
  const opciones = [
    ...ascensosPosibles(nivel.formas).map((f) => ({ valor: `forma:${f}`, texto: `Forma ${f}` })),
    ...(siguiente
      ? [{ valor: `rango:${siguiente}`, texto: `Rango ${RANGO_ETIQUETA[siguiente]}` }]
      : []),
  ]
  const [valor, setValor] = useState('')
  if (opciones.length === 0) {
    return <p className="text-tinta-suave">Este alumno no tiene más ascensos posibles.</p>
  }
  return (
    <div className="flex flex-col gap-3">
      <Seleccion
        id={`examen-${id}`}
        etiqueta={`Examen aprobado por ${nombre}`}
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
    </div>
  )
}
