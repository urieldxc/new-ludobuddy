import { NavLink, Outlet } from 'react-router-dom'
import { Button } from '@heroui/react'
import { useAuth } from '../lib/auth/contexto'
import { Avatar } from '../ui/Avatar'
import { ROL_COLOR, ROL_ETIQUETA } from '../ui/roles'

export function Shell() {
  const { perfil, cerrarSesion } = useAuth()
  if (!perfil) return null
  const gestiona = perfil.rol === 'rector' || perfil.rol === 'dean'
  const enlace = ({ isActive }: { isActive: boolean }) =>
    `rounded-lg px-3 py-2 text-sm font-semibold ${isActive ? 'bg-tinta text-white' : 'hover:bg-white'}`

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-5xl flex-col">
      <header
        className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b-4 px-4 py-3"
        style={{ borderColor: ROL_COLOR[perfil.rol] }}
      >
        <p className="font-display text-lg font-bold">Ludosport</p>
        <nav
          aria-label="Principal"
          className="order-last flex w-full flex-wrap gap-1 sm:order-none sm:w-auto sm:flex-1"
        >
          <NavLink to="/" end className={enlace}>
            Inicio
          </NavLink>
          {perfil.rol === 'alumno' ? (
            <>
              <NavLink to="/mis-clases" className={enlace}>
                Mis clases
              </NavLink>
              <NavLink to="/mi-asistencia" className={enlace}>
                Mi asistencia
              </NavLink>
              <NavLink to="/recuperaciones" className={enlace}>
                Recuperar
              </NavLink>
            </>
          ) : (
            <>
              <NavLink to="/asistencia" className={enlace}>
                Pasar lista
              </NavLink>
              <NavLink to="/reportes" className={enlace}>
                Reportes
              </NavLink>
            </>
          )}
          {gestiona ? (
            <NavLink to="/personas" className={enlace}>
              Personas
            </NavLink>
          ) : null}
          {perfil.rol === 'rector' ? (
            <NavLink to="/academias" className={enlace}>
              Academias
            </NavLink>
          ) : null}
          {gestiona
            ? [
                ['/clases', 'Clases'],
                ['/dashboard', 'Dashboard'],
                ['/alumnos', 'Alumnos'],
                ['/festivos', 'Festivos'],
                ['/invitados', 'Pruebas'],
              ].map(([ruta, texto]) => (
                <NavLink key={ruta} to={ruta} className={enlace}>
                  {texto}
                </NavLink>
              ))
            : null}
          {perfil.rol === 'rector' ? (
            <NavLink to="/periodos" className={enlace}>
              Periodos
            </NavLink>
          ) : null}
        </nav>
        <div className="flex items-center gap-3">
          <div className="hidden text-right leading-tight sm:block">
            <p className="text-sm font-semibold">{perfil.nombre}</p>
            <p className="text-xs text-tinta-suave">{ROL_ETIQUETA[perfil.rol]}</p>
          </div>
          <NavLink to="/mi-perfil" aria-label="Mi perfil" className="rounded-full">
            <Avatar nombre={perfil.nombre} rol={perfil.rol} usuarioId={perfil.id} />
          </NavLink>
          <Button variant="outline" size="sm" onPress={() => void cerrarSesion()}>
            Salir
          </Button>
        </div>
      </header>
      <main className="flex-1 px-4 py-6 sm:px-6">
        <Outlet />
      </main>
    </div>
  )
}
