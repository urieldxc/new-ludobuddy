import { useEffect, useState } from 'react'
import type { Forma, Rango } from '../../domain/formas'
import { supabase } from '../../lib/supabase/cliente'
import { NivelAlumno } from '../../ui/InsigniaForma'

/** Formas y rango del alumno: solo lectura, los ascensos los aprueba el Dean o el Rector. */
export function MiNivel() {
  const [nivel, setNivel] = useState<{ formas: Forma[]; rango: Rango } | null>(null)
  useEffect(() => {
    void supabase.rpc('niveles_visibles').then(({ data }) => {
      const yo = data?.[0]
      if (yo) setNivel({ formas: yo.formas, rango: yo.rango })
    })
  }, [])
  if (!nivel) return null
  return (
    <div className="flex flex-col gap-2">
      <h2 className="text-xl font-bold">Mi nivel</h2>
      <NivelAlumno formas={nivel.formas} rango={nivel.rango} />
      <p className="text-sm text-tinta-suave">
        Tus ascensos los propone tu profesor tras un examen y los aprueba el Dean o el Rector.
      </p>
    </div>
  )
}
