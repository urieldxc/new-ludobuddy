import { Avatar } from '../../ui/Avatar'
import { Etiqueta, Fila, Tabla } from '../../ui/Tabla'
import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase/cliente'
import { NULO } from '../../lib/supabase/rpc'

type Invitado = {
  id: string
  nombre: string
  correo: string
  telefono: string
  dia: string
  asistio: boolean | null
}

/** R12: invitados a clase de prueba que aún no se han apuntado como alumnos. */
export function InvitadosSinApuntar() {
  const [filas, setFilas] = useState<Invitado[]>([])
  const [cargando, setCargando] = useState(true)
  useEffect(() => {
    void supabase.rpc('invitados_sin_apuntar', { p_academia: NULO }).then(({ data }) => {
      setFilas((data ?? []) as Invitado[])
      setCargando(false)
    })
  }, [])
  return (
    <section className="flex max-w-4xl flex-col gap-4">
      <h1 className="text-3xl font-bold">Clases de prueba sin apuntar</h1>
      <p className="text-tinta-suave">Invitados que probaron una clase y aún no son alumnos.</p>
      {cargando ? <p className="text-tinta-suave">Cargando…</p> : null}
      {!cargando && filas.length === 0 ? (
        <p className="text-tinta-suave">No hay invitados pendientes.</p>
      ) : null}
      {filas.length > 0 ? (
        <Tabla
          columnas={['Nombre', 'Teléfono', 'Día', 'Asistencia']}
          rejilla="sm:grid-cols-[minmax(0,2fr)_1fr_1fr_7rem]"
        >
          {filas.map((i) => (
            <Fila key={i.id}>
              <div className="flex min-w-0 items-center gap-3">
                <Avatar nombre={i.nombre} rol="alumno" className="size-9" />
                <div className="min-w-0">
                  <p className="truncate font-bold">{i.nombre}</p>
                  <p className="truncate text-sm text-tinta-suave">{i.correo}</p>
                </div>
              </div>
              <span className="text-sm">{i.telefono}</span>
              <span className="text-sm text-tinta-suave">{i.dia}</span>
              {i.asistio === null ? (
                <span />
              ) : (
                <Etiqueta tono={i.asistio ? 'verde' : 'rojo'}>
                  {i.asistio ? 'Vino' : 'No vino'}
                </Etiqueta>
              )}
            </Fila>
          ))}
        </Tabla>
      ) : null}
    </section>
  )
}
