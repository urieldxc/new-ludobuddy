import { Navigate, Route, Routes } from 'react-router-dom'
import { ProveedorAuth } from './lib/auth/ProveedorAuth'
import { useAuth, type Rol } from './lib/auth/contexto'
import { Shell } from './app/Shell'
import { ProveedorPendientes } from './lib/pendientes/pendientes'
import { Login } from './features/auth/Login'
import { Registro } from './features/auth/Registro'
import { Recuperar } from './features/auth/Recuperar'
import { NuevaContrasena } from './features/auth/NuevaContrasena'
import { EstadoCuenta } from './features/auth/EstadoCuenta'
import { Inicio } from './features/inicio/Inicio'
import { MiPerfil } from './features/perfil/MiPerfil'
import { MisAlumnos } from './features/niveles/MisAlumnos'
import { Sesiones } from './features/clases/Sesiones'
import { MisClases } from './features/asistencia/MisClases'
import { RecuperarClases } from './features/recuperaciones/Recuperar'
import { MiAsistencia } from './features/seguimiento/MiAsistencia'
import { Lista } from './features/asistencia/Lista'
import {
  PaginaAjustes,
  PaginaAsistencia,
  PaginaClases,
  PaginaPersonas,
  PaginaSeguimiento,
} from './app/paginas'

function Cargando() {
  return (
    <p className="p-8 text-tinta-suave" role="status">
      Cargando…
    </p>
  )
}

/** Solo entran cuentas con sesión y estado activo (CA2, CA5). */
function Privada({ roles, children }: { roles?: Rol[]; children: React.ReactNode }) {
  const { cargando, sesion, perfil } = useAuth()
  if (cargando) return <Cargando />
  if (!sesion) return <Navigate to="/entrar" replace />
  if (!perfil) return <Cargando />
  if (perfil.estado !== 'activo') return <EstadoCuenta />
  if (roles && !roles.includes(perfil.rol)) return <Navigate to="/" replace />
  return <>{children}</>
}

/** Enlace antiguo: lleva a su pestaña nueva, que puede depender del rol (spec 010, R2). */
export function Redirigir({ a }: { a: string | ((rol: Rol) => string) }) {
  const { perfil } = useAuth()
  const destino = typeof a === 'string' ? a : perfil ? a(perfil.rol) : '/'
  return <Navigate to={destino} replace />
}

/** Las pantallas de acceso redirigen si ya hay sesión. */
function Publica({ children }: { children: React.ReactNode }) {
  const { cargando, sesion } = useAuth()
  if (cargando) return <Cargando />
  if (sesion) return <Navigate to="/" replace />
  return <>{children}</>
}

export default function App() {
  return (
    <ProveedorAuth>
      <Routes>
        <Route
          path="/entrar"
          element={
            <Publica>
              <Login />
            </Publica>
          }
        />
        <Route
          path="/registro"
          element={
            <Publica>
              <Registro />
            </Publica>
          }
        />
        <Route
          path="/recuperar"
          element={
            <Publica>
              <Recuperar />
            </Publica>
          }
        />
        <Route path="/nueva-contrasena" element={<NuevaContrasena />} />
        <Route
          element={
            <Privada>
              <ProveedorPendientes>
                <Shell />
              </ProveedorPendientes>
            </Privada>
          }
        >
          <Route index element={<Inicio />} />
          <Route
            path="personas"
            element={
              <Privada roles={['rector', 'dean']}>
                <PaginaPersonas />
              </Privada>
            }
          />
          <Route
            path="ajustes"
            element={
              <Privada roles={['rector']}>
                <PaginaAjustes />
              </Privada>
            }
          />
          <Route
            path="clases"
            element={
              <Privada roles={['rector', 'dean']}>
                <PaginaClases />
              </Privada>
            }
          />
          <Route
            path="clases/:id"
            element={
              <Privada roles={['rector', 'dean']}>
                <Sesiones />
              </Privada>
            }
          />
          <Route
            path="seguimiento"
            element={
              <Privada roles={['rector', 'dean']}>
                <PaginaSeguimiento />
              </Privada>
            }
          />
          <Route
            path="asistencia"
            element={
              <Privada roles={['profesor', 'dean', 'rector']}>
                <PaginaAsistencia />
              </Privada>
            }
          />
          <Route
            path="asistencia/:id"
            element={
              <Privada roles={['profesor', 'dean', 'rector']}>
                <Lista />
              </Privada>
            }
          />
          <Route
            path="mis-alumnos"
            element={
              <Privada roles={['profesor']}>
                <MisAlumnos />
              </Privada>
            }
          />
          <Route
            path="mis-clases"
            element={
              <Privada roles={['alumno']}>
                <MisClases />
              </Privada>
            }
          />
          <Route
            path="mi-asistencia"
            element={
              <Privada roles={['alumno']}>
                <MiAsistencia />
              </Privada>
            }
          />
          <Route
            path="recuperaciones"
            element={
              <Privada roles={['alumno']}>
                <RecuperarClases />
              </Privada>
            }
          />
          <Route
            path="mi-perfil"
            element={
              <Privada>
                <MiPerfil />
              </Privada>
            }
          />
          {/* Rutas antiguas: llevan a la pestaña nueva (spec 010, R2). */}
          <Route path="alumnos" element={<Redirigir a="/personas?pestana=alumnos" />} />
          <Route path="festivos" element={<Redirigir a="/clases?pestana=festivos" />} />
          <Route path="invitados" element={<Redirigir a="/asistencia?pestana=pruebas" />} />
          <Route path="dashboard" element={<Redirigir a="/seguimiento?pestana=dashboard" />} />
          <Route
            path="reportes"
            element={
              <Redirigir
                a={(rol) =>
                  rol === 'profesor'
                    ? '/asistencia?pestana=reportes'
                    : '/seguimiento?pestana=reportes'
                }
              />
            }
          />
          <Route path="academias" element={<Redirigir a="/ajustes?pestana=academias" />} />
          <Route path="periodos" element={<Redirigir a="/ajustes?pestana=periodos" />} />
          <Route
            path="niveles"
            element={
              <Redirigir
                a={(rol) => (rol === 'profesor' ? '/mis-alumnos' : '/personas?pestana=pendientes')}
              />
            }
          />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </ProveedorAuth>
  )
}
