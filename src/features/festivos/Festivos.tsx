import { Fila, Tabla } from '../../ui/Tabla'
import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Button } from '@heroui/react'
import { supabase } from '../../lib/supabase/cliente'
import { Campo } from '../../ui/Campo'
import { useAcademia } from '../../ui/useAcademia'

type Festivo = { id: string; fecha: string; nombre: string | null }

export function Festivos() {
  const { academiaId, selector } = useAcademia()
  const [lista, setLista] = useState<Festivo[]>([])
  const [f, setF] = useState({ fecha: '', nombre: '' })
  const [error, setError] = useState('')

  const cargar = useCallback(async () => {
    if (!academiaId) return
    const { data } = await supabase
      .from('festivos')
      .select('id, fecha, nombre')
      .eq('academia_id', academiaId)
      .order('fecha')
    setLista(data ?? [])
  }, [academiaId])
  useEffect(() => {
    void cargar()
  }, [cargar])

  async function anadir(e: FormEvent) {
    e.preventDefault()
    if (!f.fecha) {
      setError('Indica la fecha del festivo.')
      return
    }
    const { error: fallo } = await supabase.rpc('anadir_festivo', {
      p_academia: academiaId,
      p_fecha: f.fecha,
      p_nombre: f.nombre || undefined,
    })
    setError(fallo ? 'No se pudo añadir. Quizá ya existe ese día.' : '')
    if (!fallo) setF({ fecha: '', nombre: '' })
    await cargar()
  }
  async function quitar(id: string) {
    await supabase.rpc('quitar_festivo', { p_festivo: id })
    await cargar()
  }

  return (
    <section className="flex max-w-xl flex-col gap-6">
      <h1 className="text-3xl font-bold">Festivos</h1>
      <p className="text-tinta-suave">
        Las sesiones de un festivo se cancelan solas; al quitarlo se reactivan.
      </p>
      {selector}
      <form onSubmit={anadir} className="flex flex-col gap-3" noValidate>
        <Campo
          id="fecha"
          etiqueta="Fecha"
          type="date"
          value={f.fecha}
          error={error}
          onChange={(e) => setF({ ...f, fecha: e.target.value })}
        />
        <Campo
          id="nombre"
          etiqueta="Nombre (opcional)"
          value={f.nombre}
          onChange={(e) => setF({ ...f, nombre: e.target.value })}
        />
        <Button type="submit" variant="primary" className="min-h-11 self-start">
          Añadir festivo
        </Button>
      </form>
      {lista.length === 0 ? (
        <p className="text-tinta-suave">No hay festivos en esta academia.</p>
      ) : (
        <Tabla columnas={['Fecha', 'Nombre', '']} rejilla="sm:grid-cols-[10rem_minmax(0,1fr)_6rem]">
          {lista.map((x) => (
            <Fila key={x.id}>
              <span className="font-bold">{x.fecha}</span>
              <span className="text-sm text-tinta-suave">{x.nombre}</span>
              <span className="sm:justify-self-end">
                <Button size="sm" variant="outline" onPress={() => void quitar(x.id)}>
                  Quitar
                </Button>
              </span>
            </Fila>
          ))}
        </Tabla>
      )}
    </section>
  )
}
