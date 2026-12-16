import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../lib/auth/contexto'
import { IconoSeccion } from '../../ui/IconoSeccion'
import { ROL_COLOR, ROL_ETIQUETA } from '../../ui/roles'
import { seccionesDe } from '../../app/navegacion'

const ZONA = 'Europe/Madrid'

function saludo(ahora: Date): string {
  const hora = Number(
    new Intl.DateTimeFormat('es-ES', { hour: 'numeric', hourCycle: 'h23', timeZone: ZONA }).format(
      ahora,
    ),
  )
  if (hora >= 6 && hora < 14) return 'Buenos días'
  if (hora >= 14 && hora < 21) return 'Buenas tardes'
  return 'Buenas noches'
}

export function Inicio() {
  const { perfil } = useAuth()
  const [ahora] = useState(() => new Date())
  if (!perfil) return null
  const fecha = new Intl.DateTimeFormat('es-ES', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: ZONA,
  }).format(ahora)
  const accesos = seccionesDe(perfil.rol).filter((s) => s.ruta !== '/')

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col gap-1 rounded-2xl border border-linea bg-superficie px-6 py-6 sm:px-8">
        <p className="text-sm font-semibold text-tinta-suave">
          {fecha.charAt(0).toUpperCase() + fecha.slice(1)}
        </p>
        <h1 className="text-2xl sm:text-3xl">
          {saludo(ahora)}, {perfil.nombre.split(' ')[0]}
        </h1>
        <p className="mt-1 flex items-center gap-2 text-sm text-tinta-suave">
          <span
            aria-hidden="true"
            className="size-2.5 rounded-full"
            style={{ background: ROL_COLOR[perfil.rol] }}
          />
          {ROL_ETIQUETA[perfil.rol]}
        </p>
      </section>

      <section aria-labelledby="accesos" className="flex flex-col gap-3">
        <h2 id="accesos" className="text-lg">
          Accesos rápidos
        </h2>
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {accesos.map((s) => (
            <li key={s.ruta}>
              <Link
                to={s.ruta}
                className="group flex items-center gap-4 rounded-2xl border border-linea bg-superficie p-4 transition hover:-translate-y-0.5 hover:border-acento/40 hover:shadow-md"
              >
                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-acento-suave text-acento">
                  <IconoSeccion icono={s.icono} className="size-5.5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-bold">{s.texto}</span>
                  <span className="block truncate text-sm text-tinta-suave">{s.ayuda}</span>
                </span>
                <span aria-hidden="true" className="text-tinta-suave group-hover:text-acento">
                  ›
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
