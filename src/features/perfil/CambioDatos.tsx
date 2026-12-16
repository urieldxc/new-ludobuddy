import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Button } from '@heroui/react'
import { diferencias, validarCambio, type DatosPersonales } from '../../domain/cambiosDatos'
import { useAuth } from '../../lib/auth/contexto'
import { supabase } from '../../lib/supabase/cliente'
import type { Database } from '../../lib/supabase/tipos'
import { Campo } from '../../ui/Campo'

type Solicitud = Pick<
  Database['public']['Tables']['solicitudes_cambio']['Row'],
  'estado' | 'nombre' | 'telefono' | 'nacimiento' | 'motivo'
>

const fecha = (f: string) => f.split('-').reverse().join('/')
const ver = (campo: keyof DatosPersonales, valor: string) =>
  campo === 'nacimiento' ? fecha(valor) : valor || 'sin dato'

function textoError(mensaje: string): string {
  if (/CAMBIO_PENDIENTE/.test(mensaje)) return 'Ya tienes una solicitud pendiente.'
  if (/CAMBIO_SIN_DIFERENCIAS/.test(mensaje)) return 'No has cambiado ningún dato.'
  return 'No se pudo guardar. Inténtalo de nuevo.'
}

/** Datos personales de Mi perfil: se cambian mediante una solicitud que aprueba otra persona. */
export function CambioDatos() {
  const { perfil, recargarPerfil } = useAuth()
  const [ultima, setUltima] = useState<Solicitud | null>()
  const [error, setError] = useState('')
  const [aviso, setAviso] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const id = perfil?.id

  const cargar = useCallback(async () => {
    if (!id) return
    // El Dean y el Rector ven también las de otros: aquí solo la propia.
    const r = await supabase
      .from('solicitudes_cambio')
      .select('estado, nombre, telefono, nacimiento, motivo')
      .eq('perfil_id', id)
      .order('creada_en', { ascending: false })
      .limit(1)
      .maybeSingle()
    if (r.error) setError('No se pudieron cargar tus datos.')
    else setUltima(r.data)
  }, [id])
  useEffect(() => {
    void cargar()
  }, [cargar])

  if (!perfil) return null
  const actual: DatosPersonales = {
    nombre: perfil.nombre,
    telefono: perfil.telefono,
    nacimiento: perfil.nacimiento,
  }
  const rector = perfil.rol === 'rector'

  async function enviar(datos: DatosPersonales) {
    setOcupado(true)
    setError('')
    setAviso('')
    const { error: fallo } = await supabase.rpc('solicitar_cambio', {
      p_nombre: datos.nombre.trim(),
      p_telefono: datos.telefono.trim(),
      p_nacimiento: datos.nacimiento,
    })
    if (fallo) setError(textoError(fallo.message))
    else if (rector) {
      await recargarPerfil()
      setAviso('Datos guardados.')
    }
    await cargar()
    setOcupado(false)
  }

  async function cancelar() {
    setOcupado(true)
    setError('')
    const { error: fallo } = await supabase.rpc('cancelar_cambio')
    if (fallo) setError('No se pudo cancelar. Puede que ya esté resuelta.')
    // Si la aprobaron mientras tanto, los datos del perfil habrán cambiado.
    await recargarPerfil()
    await cargar()
    setOcupado(false)
  }

  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-linea bg-superficie p-5">
      <h2 className="text-xl">Mis datos</h2>
      {error ? (
        <p role="alert" className="text-sm font-semibold text-error">
          {error}
        </p>
      ) : null}
      {aviso ? (
        <p role="status" className="text-sm font-semibold text-profesor">
          {aviso}
        </p>
      ) : null}

      {ultima === undefined ? (
        error ? null : (
          <p className="text-tinta-suave">Cargando…</p>
        )
      ) : ultima?.estado === 'pendiente' ? (
        <>
          <p role="status" className="text-sm">
            Tienes un cambio pendiente de aprobación. Mientras tanto se ven tus datos anteriores.
          </p>
          <dl className="flex flex-col gap-2 text-sm">
            {diferencias(actual, ultima).map((d) => (
              <div key={d.campo} className="flex flex-wrap items-baseline gap-x-2">
                <dt className="font-semibold">{d.etiqueta}:</dt>
                <dd className="text-tinta-suave line-through">{ver(d.campo, d.antes)}</dd>
                <dd className="font-bold">{ver(d.campo, d.despues)}</dd>
              </div>
            ))}
          </dl>
          <Button
            variant="outline"
            className="self-start"
            isDisabled={ocupado}
            onPress={() => void cancelar()}
          >
            Cancelar solicitud
          </Button>
        </>
      ) : (
        <>
          {ultima?.estado === 'rechazada' ? (
            <p role="status" className="rounded-xl bg-error/10 px-4 py-3 text-sm text-error">
              Tu último cambio se rechazó{ultima.motivo ? `: ${ultima.motivo}` : '.'}
            </p>
          ) : null}
          <Formulario actual={actual} rector={rector} ocupado={ocupado} onEnviar={enviar} />
        </>
      )}
    </div>
  )
}

function Formulario({
  actual,
  rector,
  ocupado,
  onEnviar,
}: {
  actual: DatosPersonales
  rector: boolean
  ocupado: boolean
  onEnviar: (datos: DatosPersonales) => Promise<void>
}) {
  const [datos, setDatos] = useState(actual)
  const [errores, setErrores] = useState<ReturnType<typeof validarCambio>['errores']>({})
  const [hoy] = useState(() =>
    new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Madrid' }),
  )

  function enviar(e: FormEvent) {
    e.preventDefault()
    const r = validarCambio(actual, datos, hoy)
    setErrores(r.errores)
    if (r.ok) void onEnviar(datos)
  }

  return (
    <form noValidate onSubmit={enviar} className="flex flex-col gap-3">
      <Campo
        id="perfil-nombre"
        etiqueta="Nombre"
        autoComplete="name"
        value={datos.nombre}
        error={errores.nombre}
        onChange={(e) => setDatos({ ...datos, nombre: e.target.value })}
      />
      <Campo
        id="perfil-telefono"
        etiqueta="Teléfono"
        type="tel"
        autoComplete="tel"
        value={datos.telefono}
        error={errores.telefono}
        onChange={(e) => setDatos({ ...datos, telefono: e.target.value })}
      />
      <Campo
        id="perfil-nacimiento"
        etiqueta="Fecha de nacimiento"
        type="date"
        max={hoy}
        value={datos.nacimiento}
        error={errores.nacimiento}
        onChange={(e) => setDatos({ ...datos, nacimiento: e.target.value })}
      />
      {errores.formulario ? (
        <p role="alert" className="text-sm text-error">
          {errores.formulario}
        </p>
      ) : null}
      {rector ? null : (
        <p className="text-sm text-tinta-suave">El cambio se aplica cuando lo aprueben.</p>
      )}
      <Button type="submit" variant="primary" className="self-start" isDisabled={ocupado}>
        {rector ? 'Guardar' : 'Pedir cambio'}
      </Button>
    </form>
  )
}
