import { useCallback, useEffect, useState } from 'react'
import type { Forma, Rango } from '../../domain/formas'
import { supabase } from '../../lib/supabase/cliente'

export type Ascenso = {
  id: string
  alumno_id: string
  alumno_nombre: string
  tipo: string
  forma: Forma | null
  rango: Rango | null
  propuesto_nombre: string
  estado: 'pendiente' | 'aprobada' | 'rechazada' | 'cancelada'
  motivo: string | null
}

export function textoError(mensaje: string): string {
  if (/ASCENSO_PENDIENTE/.test(mensaje)) return 'Ya hay una propuesta pendiente de eso.'
  if (/ASCENSO_INVALIDO/.test(mensaje)) return 'Ese ascenso no es válido para el nivel actual.'
  if (/ASCENSO_RESUELTO/.test(mensaje)) return 'Esa propuesta ya no está pendiente.'
  if (/CUENTA_NO_ACTIVA/.test(mensaje)) return 'La cuenta del alumno no está activa.'
  return 'No se pudo completar la acción.'
}

/**
 * Propuestas de ascenso que ve el usuario (el servidor filtra por rol) y la forma de actuar sobre ellas.
 * `ejecutar` devuelve true si salió bien; en ese caso recarga la lista y avisa con `onCambio`.
 */
export function useAscensos(onCambio?: () => void) {
  const [ascensos, setAscensos] = useState<Ascenso[] | null>(null)
  const [error, setError] = useState('')

  const cargar = useCallback(async () => {
    const { data, error: fallo } = await supabase.rpc('ascensos_visibles')
    if (fallo) {
      setError('No se pudieron cargar las propuestas.')
      return
    }
    setAscensos((data ?? []) as Ascenso[])
  }, [])
  useEffect(() => {
    void cargar()
  }, [cargar])

  async function ejecutar(accion: PromiseLike<{ error: { message: string } | null }>) {
    setError('')
    const { error: fallo } = await accion
    if (fallo) {
      setError(textoError(fallo.message))
      return false
    }
    await cargar()
    onCambio?.()
    return true
  }

  return { ascensos, error, ejecutar }
}
