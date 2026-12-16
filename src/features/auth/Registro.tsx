import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Button } from '@heroui/react'
import { supabase } from '../../lib/supabase/cliente'
import { esMenorDeEdad } from '../../domain/constantes'
import { validarRegistro, type CampoRegistro, type RolRegistrable } from '../../domain/registro'
import { Campo, Seleccion } from '../../ui/Campo'
import { PantallaAcceso } from '../../ui/PantallaAcceso'
import { ROL_COLOR } from '../../ui/roles'

const hoyISO = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Madrid' })

type Academia = { id: string; nombre: string }

export function Registro() {
  const navegar = useNavigate()
  const [academias, setAcademias] = useState<Academia[] | null>(null)
  const [f, setF] = useState({
    nombre: '',
    correo: '',
    telefono: '',
    contrasena: '',
    nacimiento: '',
    rol: 'alumno' as RolRegistrable,
    academiaId: '',
    tutorNombre: '',
    tutorContacto: '',
    tutorConsentimiento: false,
  })
  const [errores, setErrores] = useState<Partial<Record<CampoRegistro, string>>>({})
  const [errorEnvio, setErrorEnvio] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [enviado, setEnviado] = useState(false)

  useEffect(() => {
    void supabase
      .from('academias')
      .select('id, nombre')
      .order('nombre')
      .then(({ data }) => setAcademias(data ?? []))
  }, [])

  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((a) => ({ ...a, [k]: v }))
  const esMenor =
    f.rol === 'alumno' &&
    /^\d{4}-\d{2}-\d{2}$/.test(f.nacimiento) &&
    esMenorDeEdad(f.nacimiento, hoyISO())

  async function enviar(e: FormEvent) {
    e.preventDefault()
    setErrorEnvio('')
    const r = validarRegistro(
      {
        nombre: f.nombre,
        correo: f.correo,
        telefono: f.telefono,
        contrasena: f.contrasena,
        nacimiento: f.nacimiento,
        rol: f.rol,
        academiaId: f.academiaId,
        tutor: esMenor
          ? {
              nombre: f.tutorNombre,
              contacto: f.tutorContacto,
              consentimiento: f.tutorConsentimiento,
            }
          : undefined,
      },
      hoyISO(),
    )
    setErrores(r.errores)
    if (!r.ok) return

    setEnviando(true)
    const { error } = await supabase.auth.signUp({
      email: f.correo.trim(),
      password: f.contrasena,
      options: {
        data: {
          rol: f.rol,
          academia_id: f.academiaId,
          nombre: f.nombre.trim(),
          telefono: f.telefono.trim(),
          nacimiento: f.nacimiento,
          ...(esMenor
            ? {
                tutor_nombre: f.tutorNombre.trim(),
                tutor_contacto: f.tutorContacto.trim(),
                tutor_consentimiento: f.tutorConsentimiento,
              }
            : {}),
        },
      },
    })
    setEnviando(false)
    if (error) {
      setErrorEnvio(
        /already|registered/i.test(error.message)
          ? 'Ya existe una cuenta con ese correo. Entra o recupera la contraseña.'
          : /database error/i.test(error.message)
            ? 'No se pudo crear la solicitud. Puede que tu academia ya tenga un Dean.'
            : 'No se pudo enviar la solicitud. Inténtalo de nuevo.',
      )
      return
    }
    setEnviado(true)
    // Con la confirmación de correo desactivada, ya hay sesión y se muestra el estado pendiente.
    const { data } = await supabase.auth.getSession()
    if (data.session) navegar('/', { replace: true })
  }

  if (enviado) {
    return (
      <PantallaAcceso titulo="Solicitud enviada" hoja={ROL_COLOR[f.rol]}>
        <p className="rounded-lg bg-superficie p-4" role="status">
          Revisa tu correo para confirmar la cuenta. Cuando la apruebe{' '}
          {f.rol === 'dean' ? 'el Rector' : 'el Dean de tu academia'}, podrás entrar.
        </p>
        <Link to="/entrar" className="text-sm font-semibold underline underline-offset-4">
          Ir a entrar
        </Link>
      </PantallaAcceso>
    )
  }

  return (
    <PantallaAcceso
      titulo="Crea tu cuenta"
      subtitulo="Tu solicitud la revisa quien dirige tu academia antes de que puedas entrar."
      hoja={ROL_COLOR[f.rol]}
    >
      <form onSubmit={enviar} className="flex flex-col gap-4" noValidate>
        <Seleccion
          id="rol"
          etiqueta="Soy"
          value={f.rol}
          onChange={(e) => set('rol', e.target.value as RolRegistrable)}
          error={errores.rol}
        >
          <option value="alumno">Alumno</option>
          <option value="profesor">Profesor</option>
          <option value="dean">Dean de una academia</option>
        </Seleccion>
        <Seleccion
          id="academia"
          etiqueta="Academia"
          value={f.academiaId}
          onChange={(e) => set('academiaId', e.target.value)}
          error={errores.academiaId}
        >
          <option value="">{academias === null ? 'Cargando…' : 'Elige tu academia'}</option>
          {(academias ?? []).map((a) => (
            <option key={a.id} value={a.id}>
              {a.nombre}
            </option>
          ))}
        </Seleccion>
        {academias && academias.length === 0 ? (
          <p className="text-sm text-tinta-suave">
            Todavía no hay academias creadas. El Rector tiene que crear la tuya primero.
          </p>
        ) : null}
        <Campo
          id="nombre"
          etiqueta="Nombre y apellidos"
          autoComplete="name"
          value={f.nombre}
          onChange={(e) => set('nombre', e.target.value)}
          error={errores.nombre}
        />
        <Campo
          id="correo"
          etiqueta="Correo"
          type="email"
          autoComplete="email"
          value={f.correo}
          onChange={(e) => set('correo', e.target.value)}
          error={errores.correo}
        />
        <Campo
          id="telefono"
          etiqueta="Teléfono"
          type="tel"
          autoComplete="tel"
          value={f.telefono}
          onChange={(e) => set('telefono', e.target.value)}
          error={errores.telefono}
        />
        <Campo
          id="nacimiento"
          etiqueta="Fecha de nacimiento"
          type="date"
          max={hoyISO()}
          value={f.nacimiento}
          onChange={(e) => set('nacimiento', e.target.value)}
          error={errores.nacimiento}
        />
        <Campo
          id="contrasena"
          etiqueta="Contraseña"
          type="password"
          autoComplete="new-password"
          value={f.contrasena}
          onChange={(e) => set('contrasena', e.target.value)}
          error={errores.contrasena}
          ayuda="Mínimo 8 caracteres."
        />

        {esMenor ? (
          <fieldset className="flex flex-col gap-4 rounded-xl border-2 border-alumno/60 bg-superficie p-4">
            <legend className="px-1 font-display text-lg font-bold">Datos de tu tutor</legend>
            <p className="text-sm text-tinta-suave">
              Como eres menor de 18 años, necesitamos los datos de tu tutor. El Dean los verificará.
            </p>
            <Campo
              id="tutor-nombre"
              etiqueta="Nombre del tutor"
              value={f.tutorNombre}
              onChange={(e) => set('tutorNombre', e.target.value)}
              error={errores.tutorNombre}
            />
            <Campo
              id="tutor-contacto"
              etiqueta="Teléfono o correo del tutor"
              value={f.tutorContacto}
              onChange={(e) => set('tutorContacto', e.target.value)}
              error={errores.tutorContacto}
            />
            <label className="flex items-start gap-3 text-sm">
              <input
                type="checkbox"
                className="mt-1 size-5"
                checked={f.tutorConsentimiento}
                onChange={(e) => set('tutorConsentimiento', e.target.checked)}
              />
              <span>Mi tutor sabe que me apunto y da su consentimiento.</span>
            </label>
            {errores.tutorConsentimiento ? (
              <p role="alert" className="text-sm text-error">
                {errores.tutorConsentimiento}
              </p>
            ) : null}
          </fieldset>
        ) : null}

        {errorEnvio ? (
          <p role="alert" className="text-sm font-semibold text-error">
            {errorEnvio}
          </p>
        ) : null}
        <Button type="submit" variant="primary" isPending={enviando} className="min-h-11">
          Enviar solicitud
        </Button>
      </form>
      <Link to="/entrar" className="text-sm font-semibold underline underline-offset-4">
        Ya tengo cuenta
      </Link>
    </PantallaAcceso>
  )
}
