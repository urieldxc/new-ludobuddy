import { useAuth } from '../../lib/auth/contexto'
import { ROL_COLOR, ROL_ETIQUETA } from '../../ui/roles'

const SIGUIENTE: Record<string, string> = {
  rector:
    'Crea las academias y aprueba a sus Deans. Las clases y la asistencia llegan en los siguientes hitos.',
  dean: 'Aprueba a profesores y alumnos de tu academia. Las clases y la asistencia llegan en los siguientes hitos.',
  profesor: 'Aquí verás tus clases y pasarás lista cuando estén disponibles.',
  alumno: 'Aquí verás tus clases, avisarás de tus ausencias y seguirás tu asistencia.',
}

export function Inicio() {
  const { perfil } = useAuth()
  if (!perfil) return null
  return (
    <section className="flex max-w-xl flex-col gap-3">
      <p className="text-sm font-semibold" style={{ color: ROL_COLOR[perfil.rol] }}>
        {ROL_ETIQUETA[perfil.rol]}
      </p>
      <h1 className="text-3xl font-bold">Hola, {perfil.nombre.split(' ')[0]}</h1>
      <p className="text-tinta-suave">{SIGUIENTE[perfil.rol]}</p>
    </section>
  )
}
