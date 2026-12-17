import { SesionesAsistencia } from '../features/asistencia/Sesiones'
import { InvitadosSinApuntar } from '../features/asistencia/InvitadosSinApuntar'
import { Alumnos } from '../features/alumnos/Alumnos'
import { Cuentas, Pendientes } from '../features/personas/Personas'
import { Clases } from '../features/clases/Clases'
import { Festivos } from '../features/festivos/Festivos'
import { Dashboard } from '../features/dashboard/Dashboard'
import { Reportes } from '../features/reportes/Reportes'
import { Academias } from '../features/academias/Academias'
import { Periodos } from '../features/periodos/Periodos'
import { useAuth } from '../lib/auth/contexto'
import { PaginaConPestanas } from '../ui/Pestanas'

/** Entradas del menú con pestañas (spec 010, R1). Cada pestaña es una pantalla que ya existía. */

export function PaginaAsistencia() {
  const { perfil } = useAuth()
  const gestiona = perfil?.rol === 'rector' || perfil?.rol === 'dean'
  return (
    <PaginaConPestanas
      titulo="Pasar lista"
      pestanas={[
        { id: 'sesiones', texto: 'Sesiones', contenido: <SesionesAsistencia /> },
        ...(gestiona
          ? [{ id: 'pruebas', texto: 'Pruebas', contenido: <InvitadosSinApuntar /> }]
          : [{ id: 'reportes', texto: 'Reportes', contenido: <Reportes /> }]),
      ]}
    />
  )
}

export function PaginaPersonas() {
  return (
    <PaginaConPestanas
      titulo="Personas"
      pestanas={[
        { id: 'alumnos', texto: 'Alumnos', contenido: <Alumnos /> },
        { id: 'cuentas', texto: 'Cuentas', contenido: <Cuentas /> },
        { id: 'pendientes', texto: 'Pendientes', contenido: <Pendientes /> },
      ]}
    />
  )
}

export function PaginaClases() {
  return (
    <PaginaConPestanas
      titulo="Clases"
      pestanas={[
        { id: 'clases', texto: 'Clases', contenido: <Clases /> },
        { id: 'festivos', texto: 'Festivos', contenido: <Festivos /> },
      ]}
    />
  )
}

export function PaginaSeguimiento() {
  return (
    <PaginaConPestanas
      titulo="Seguimiento"
      pestanas={[
        { id: 'dashboard', texto: 'Dashboard', contenido: <Dashboard /> },
        { id: 'reportes', texto: 'Reportes', contenido: <Reportes /> },
      ]}
    />
  )
}

export function PaginaAjustes() {
  return (
    <PaginaConPestanas
      titulo="Ajustes"
      pestanas={[
        { id: 'academias', texto: 'Academias', contenido: <Academias /> },
        { id: 'periodos', texto: 'Periodos', contenido: <Periodos /> },
      ]}
    />
  )
}
