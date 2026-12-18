import { useRef, useState, type ChangeEvent } from 'react'
import { Button } from '@heroui/react'
import { supabase } from '../../lib/supabase/cliente'
import { hoyMadrid } from '../../lib/supabase/rpc'
import { validarFilasAlumnos, type ResultadoCsv } from '../../domain/csvAlumnos'
import { leerCsv } from '../../lib/csv/leerCsv'

type Envio = { correo: string; ok: boolean; error?: string }

/** Carga de alumnos por CSV: valida, muestra el resumen por fila y solo importa las válidas (R5, R6). */
export function CargaCsv({
  academiaId,
  clases,
  onImportado,
}: {
  academiaId: string
  clases: string[]
  onImportado: () => void
}) {
  const [resultado, setResultado] = useState<ResultadoCsv | null>(null)
  const [aviso, setAviso] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [envios, setEnvios] = useState<Envio[] | null>(null)
  const entrada = useRef<HTMLInputElement>(null)
  const [nombreArchivo, setNombreArchivo] = useState('')

  async function elegir(e: ChangeEvent<HTMLInputElement>) {
    const archivo = e.target.files?.[0]
    setNombreArchivo(archivo?.name ?? '')
    setEnvios(null)
    setResultado(null)
    setAviso('')
    if (!archivo) return
    const { filas, faltan } = leerCsv(await archivo.text())
    if (faltan.length) {
      setAviso(`Faltan columnas obligatorias: ${faltan.join(', ')}.`)
      return
    }
    const { data } = await supabase.from('perfiles').select('correo')
    setResultado(
      validarFilasAlumnos(filas, {
        hoy: hoyMadrid(),
        clases,
        correosExistentes: (data ?? []).map((p) => p.correo),
      }),
    )
  }

  async function importar() {
    if (!resultado) return
    setEnviando(true)
    const { data, error } = await supabase.functions.invoke('crear-alumnos', {
      body: {
        academiaId,
        alumnos: resultado.validas,
        redirectTo: `${window.location.origin}${import.meta.env.BASE_URL}nueva-contrasena`,
      },
    })
    setEnviando(false)
    if (error) {
      setAviso('No se pudo completar la importación.')
      return
    }
    setEnvios((data as { resultados: Envio[] }).resultados)
    setResultado(null)
    onImportado()
  }

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-linea bg-superficie p-5">
      <h2 className="text-lg font-bold">Importar alumnos desde CSV</h2>
      <p className="text-sm text-tinta-suave">
        Columnas: nombre, correo y nacimiento (AAAA-MM-DD) son obligatorias. Opcionales: teléfono,
        clases (separadas por «;») y, para menores de 18, tutor_nombre, tutor_contacto y
        tutor_consentimiento (sí). Cada alumno recibe un enlace para elegir su contraseña.
      </p>
      <input
        ref={entrada}
        type="file"
        accept=".csv,text/csv"
        aria-label="Archivo CSV"
        className="sr-only"
        onChange={(e) => void elegir(e)}
      />
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="secondary" onPress={() => entrada.current?.click()}>
          Elegir archivo CSV
        </Button>
        <span className="text-sm text-tinta-suave">
          {nombreArchivo || 'Ningún archivo elegido'}
        </span>
      </div>
      {aviso ? (
        <p role="alert" className="text-sm font-semibold text-error">
          {aviso}
        </p>
      ) : null}
      {resultado ? (
        <>
          <p className="font-semibold">
            {resultado.resumen.validas} de {resultado.resumen.total} filas son válidas
            {resultado.resumen.conErrores ? ` · ${resultado.resumen.conErrores} con errores` : ''}.
          </p>
          <ul className="flex flex-col gap-1 text-sm">
            {resultado.filas
              .filter((f) => f.errores.length)
              .map((f) => (
                <li key={f.fila}>
                  <strong>Fila {f.fila}:</strong> {f.errores.join(' ')}
                </li>
              ))}
          </ul>
          <Button
            variant="primary"
            isPending={enviando}
            isDisabled={resultado.validas.length === 0}
            onPress={() => void importar()}
            className="min-h-11 self-start"
          >
            Importar {resultado.validas.length} alumnos
          </Button>
        </>
      ) : null}
      {envios ? (
        <ul className="flex flex-col gap-1 text-sm" role="status">
          {envios.map((x) => (
            <li key={x.correo} className={x.ok ? '' : 'text-error'}>
              {x.correo}: {x.ok ? 'creado y con invitación enviada' : x.error}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}
