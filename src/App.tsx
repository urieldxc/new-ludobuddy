import { Navigate, Route, Routes } from 'react-router-dom'
import { ProveedorAuth } from './lib/auth/ProveedorAuth'
import { useAuth, type Rol } from './lib/auth/contexto'
import { Shell } from './app/Shell'
import { Login } from './features/auth/Login'
import { Registro } from './features/auth/Registro'
import { Recuperar } from './features/auth/Recuperar'
import { NuevaContrasena } from './features/auth/NuevaContrasena'
import { EstadoCuenta } from './features/auth/EstadoCuenta'
import { Inicio } from './features/inicio/Inicio'
import { MiPerfil } from './features/perfil/MiPerfil'
import { Personas } from './features/personas/Personas'
import { Academias } from './features/academias/Academias'
import { Periodos } from './features/periodos/Periodos'
import { Clases } from './features/clases/Clases'
import { Niveles } from './features/niveles/Niveles'
import { Sesiones } from './features/clases/Sesiones'
import { Festivos } from './features/festivos/Festivos'
import { Alumnos } from './features/alumnos/Alumnos'
import { MisClases } from './features/asistencia/MisClases'
import { SesionesAsistencia } from './features/asistencia/Sesiones'
import { RecuperarClases } from './features/recuperaciones/Recuperar'
import { MiAsistencia } from './features/seguimiento/MiAsistencia'
import { Reportes } from './features/reportes/Reportes'
import { Dashboard } from './features/dashboard/Dashboard'
import { Lista } from './features/asistencia/Lista'
import { InvitadosSinApuntar } from './features/asistencia/InvitadosSinApuntar'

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
              <Shell />
            </Privada>
          }
        >
          <Route index element={<Inicio />} />
          <Route
            path="personas"
            element={
              <Privada roles={['rector', 'dean']}>
                <Personas />
              </Privada>
            }
          />
          <Route
            path="academias"
            element={
              <Privada roles={['rector']}>
                <Academias />
              </Privada>
            }
          />
          <Route
            path="periodos"
            element={
              <Privada roles={['rector']}>
                <Periodos />
              </Privada>
            }
          />
          <Route
            path="niveles"
            element={
              <Privada roles={['profesor', 'dean', 'rector']}>
                <Niveles />
              </Privada>
            }
          />
          <Route
            path="clases"
            element={
              <Privada roles={['rector', 'dean']}>
                <Clases />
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
            path="festivos"
            element={
              <Privada roles={['rector', 'dean']}>
                <Festivos />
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
            path="mi-asistencia"
            element={
              <Privada roles={['alumno']}>
                <MiAsistencia />
              </Privada>
            }
          />
          <Route
            path="reportes"
            element={
              <Privada roles={['profesor', 'dean', 'rector']}>
                <Reportes />
              </Privada>
            }
          />
          <Route
            path="dashboard"
            element={
              <Privada roles={['dean', 'rector']}>
                <Dashboard />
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
            path="asistencia"
            element={
              <Privada roles={['profesor', 'dean', 'rector']}>
                <SesionesAsistencia />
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
            path="invitados"
            element={
              <Privada roles={['dean', 'rector']}>
                <InvitadosSinApuntar />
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
          <Route
            path="alumnos"
            element={
              <Privada roles={['rector', 'dean']}>
                <Alumnos />
              </Privada>
            }
          />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </ProveedorAuth>
  )
}
