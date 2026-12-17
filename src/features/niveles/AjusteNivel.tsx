import { useState } from 'react'
import { Button } from '@heroui/react'
import {
  conjuntoFormasValido,
  FORMAS,
  RANGO_ETIQUETA,
  RANGOS,
  type Forma,
  type Rango,
} from '../../domain/formas'
import { supabase } from '../../lib/supabase/cliente'
import { Seleccion } from '../../ui/Campo'
import { textoError } from './ascensos'

type Alumno = { alumno_id: string; nombre: string; rango: Rango; formas: Forma[] }

/** El Dean (su academia) o el Rector fijan directamente la forma y el rango de un alumno (spec 009). */
export function AjusteNivel({ alumno, onGuardado }: { alumno: Alumno; onGuardado: () => void }) {
  const [formas, setFormas] = useState<Forma[]>(alumno.formas)
  const [rango, setRango] = useState<Rango>(alumno.rango)
  const [error, setError] = useState('')
  const valido = conjuntoFormasValido(formas)
  const alternar = (f: Forma) =>
    setFormas((fs) => (fs.includes(f) ? fs.filter((x) => x !== f) : [...fs, f]))

  async function guardar() {
    setError('')
    const { error: fallo } = await supabase.rpc('ajustar_nivel', {
      p_alumno: alumno.alumno_id,
      p_formas: formas,
      p_rango: rango,
    })
    if (fallo) setError(textoError(fallo.message))
    else onGuardado()
  }

  return (
    <div className="flex flex-col gap-3 rounded-xl bg-papel/60 px-4 py-4">
      <fieldset className="flex flex-col gap-2">
        <legend className="text-sm font-semibold">Formas que cursa</legend>
        <div className="flex flex-wrap gap-x-4 gap-y-2">
          {FORMAS.map((f) => (
            <label key={f} className="flex items-center gap-1.5 text-sm">
              <input type="checkbox" checked={formas.includes(f)} onChange={() => alternar(f)} />
              {f}
            </label>
          ))}
        </div>
      </fieldset>
      <Seleccion
        id={`rango-${alumno.alumno_id}`}
        etiqueta="Rango"
        value={rango}
        onChange={(e) => setRango(e.target.value as Rango)}
      >
        {RANGOS.map((r) => (
          <option key={r} value={r}>
            {RANGO_ETIQUETA[r]}
          </option>
        ))}
      </Seleccion>
      {!valido ? (
        <p className="text-sm text-error">
          Una forma básica sola, o sable largo avanzado con como mucho una forma por arma.
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="text-sm font-semibold text-error">
          {error}
        </p>
      ) : null}
      <div>
        <Button variant="primary" isDisabled={!valido} onPress={() => void guardar()}>
          Guardar ajuste
        </Button>
      </div>
    </div>
  )
}
