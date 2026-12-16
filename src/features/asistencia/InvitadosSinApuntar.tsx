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
    <section className="flex max-w-2xl flex-col gap-4">
      <h1 className="text-3xl font-bold">Clases de prueba sin apuntar</h1>
      <p className="text-tinta-suave">Invitados que probaron una clase y aún no son alumnos.</p>
      {cargando ? <p className="text-tinta-suave">Cargando…</p> : null}
      {!cargando && filas.length === 0 ? (
        <p className="text-tinta-suave">No hay invitados pendientes.</p>
      ) : null}
      <ul className="flex flex-col divide-y divide-linea rounded-xl border border-linea bg-white">
        {filas.map((i) => (
          <li key={i.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
            <span>
              <span className="font-semibold">{i.nombre}</span>
              <span className="block text-sm text-tinta-suave">
                {i.correo} · {i.telefono}
              </span>
            </span>
            <span className="text-sm text-tinta-suave">
              {i.dia}
              {i.asistio === null ? '' : i.asistio ? ' · vino' : ' · no vino'}
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}
