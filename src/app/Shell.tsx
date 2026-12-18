import { useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { useAuth, type Perfil } from '../lib/auth/contexto'
import { Avatar } from '../ui/Avatar'
import { BotonTema } from '../ui/BotonTema'
import { ContadorPendientes } from '../ui/ContadorPendientes'
import { IconoSeccion } from '../ui/IconoSeccion'
import { ROL_COLOR, ROL_ETIQUETA } from '../ui/roles'
import { seccionesDe } from './navegacion'

function Marca() {
  return (
    <div className="flex items-center gap-2.5 px-2">
      <img src={`${import.meta.env.BASE_URL}logo.png`} alt="" className="size-9" />
      <span className="font-display text-lg font-extrabold tracking-tight">Ludobuddy</span>
    </div>
  )
}

/** Logo grande y casi transparente al fondo del menú, recortado por el borde. */
function MarcaDeAgua() {
  return (
    <img
      src={`${import.meta.env.BASE_URL}logo.png`}
      alt=""
      aria-hidden="true"
      className="pointer-events-none absolute -bottom-10 left-1/2 w-72 max-w-none -translate-x-1/2 select-none opacity-5"
    />
  )
}

function Menu({ perfil }: { perfil: Perfil }) {
  const enlace = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-3 rounded-xl px-3 py-2.5 text-[0.95rem] font-semibold transition-colors ${
      isActive ? 'bg-acento-suave text-acento' : 'text-tinta-suave hover:bg-papel hover:text-tinta'
    }`
  return (
    <nav aria-label="Principal" className="flex flex-col gap-0.5">
      {seccionesDe(perfil.rol).map((s) => (
        <NavLink key={s.ruta} to={s.ruta} end={s.ruta === '/'} className={enlace}>
          <IconoSeccion icono={s.icono} />
          {s.texto}
          {s.ruta === '/personas' ? <ContadorPendientes /> : null}
        </NavLink>
      ))}
    </nav>
  )
}

function Usuario({ perfil, onSalir }: { perfil: Perfil; onSalir: () => void }) {
  return (
    <div className="relative flex items-center gap-3 rounded-xl border border-linea bg-superficie p-2.5">
      <NavLink to="/mi-perfil" aria-label="Mi perfil" className="rounded-full">
        <Avatar nombre={perfil.nombre} rol={perfil.rol} usuarioId={perfil.id} className="size-9" />
      </NavLink>
      <div className="min-w-0 flex-1 leading-tight">
        <p className="truncate text-sm font-bold">{perfil.nombre}</p>
        <p className="flex items-center gap-1.5 text-xs text-tinta-suave">
          <span
            aria-hidden="true"
            className="size-2 rounded-full"
            style={{ background: ROL_COLOR[perfil.rol] }}
          />
          {ROL_ETIQUETA[perfil.rol]}
        </p>
      </div>
      <button
        type="button"
        onClick={onSalir}
        className="rounded-lg px-2 py-1.5 text-xs font-semibold text-tinta-suave hover:bg-papel hover:text-tinta"
      >
        Salir
      </button>
    </div>
  )
}

export function Shell() {
  const { perfil, cerrarSesion } = useAuth()
  const [abierto, setAbierto] = useState(false)

  if (!perfil) return null
  const salir = () => void cerrarSesion()

  return (
    <div className="min-h-dvh lg:pl-64">
      {/* Escritorio: barra lateral fija */}
      <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col gap-6 overflow-hidden border-r border-linea bg-superficie px-4 py-5 lg:flex">
        <MarcaDeAgua />
        <Marca />
        <div className="flex-1 overflow-y-auto">
          <Menu perfil={perfil} />
        </div>
        <BotonTema />
        <Usuario perfil={perfil} onSalir={salir} />
      </aside>

      {/* Móvil: barra superior y cajón */}
      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-linea bg-superficie/90 px-4 py-3 backdrop-blur lg:hidden">
        <button
          type="button"
          aria-label="Abrir menú"
          aria-expanded={abierto}
          onClick={() => setAbierto(true)}
          className="grid size-10 place-items-center rounded-xl hover:bg-papel"
        >
          <svg
            viewBox="0 0 24 24"
            className="size-6"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M4 7h16M4 12h16M4 17h16" />
          </svg>
        </button>
        <Marca />
        <NavLink to="/mi-perfil" aria-label="Mi perfil" className="rounded-full">
          <Avatar
            nombre={perfil.nombre}
            rol={perfil.rol}
            usuarioId={perfil.id}
            className="size-9"
          />
        </NavLink>
      </header>
      {abierto ? (
        <div className="fixed inset-0 z-30 lg:hidden">
          <button
            type="button"
            aria-label="Cerrar menú"
            onClick={() => setAbierto(false)}
            className="absolute inset-0 bg-black/50"
          />
          {/* Al pulsar cualquier enlace del cajón, se cierra. */}
          <aside
            onClick={(e) => {
              if ((e.target as HTMLElement).closest('a')) setAbierto(false)
            }}
            className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col gap-6 overflow-hidden bg-superficie px-4 py-5 shadow-xl"
          >
            <MarcaDeAgua />
            <Marca />
            <div className="flex-1 overflow-y-auto">
              <Menu perfil={perfil} />
            </div>
            <BotonTema />
            <Usuario perfil={perfil} onSalir={salir} />
          </aside>
        </div>
      ) : null}

      <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-8 sm:py-8">
        <Outlet />
      </main>
    </div>
  )
}
