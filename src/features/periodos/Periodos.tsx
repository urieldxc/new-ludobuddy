import { Fila, Tabla } from '../../ui/Tabla'
import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Button } from '@heroui/react'
import { supabase } from '../../lib/supabase/cliente'
import { Campo } from '../../ui/Campo'

type Periodo = { id: string; nombre: string; inicio: string; fin: string }

export function Periodos() {
  const [lista, setLista] = useState<Periodo[] | null>(null)
  const [f, setF] = useState({ nombre: '', inicio: '', fin: '' })
  const [error, setError] = useState('')

  const cargar = useCallback(async () => {
    const { data } = await supabase
      .from('periodos')
      .select('*')
      .order('inicio', { ascending: false })
    setLista(data ?? [])
  }, [])
  useEffect(() => {
    void cargar()
  }, [cargar])

  async function crear(e: FormEvent) {
    e.preventDefault()
    if (!f.nombre.trim() || !f.inicio || !f.fin || f.fin <= f.inicio) {
      setError('Indica un nombre y unas fechas válidas (el fin, después del inicio).')
      return
    }
    const { error: fallo } = await supabase.rpc('crear_periodo', {
      p_nombre: f.nombre,
      p_inicio: f.inicio,
      p_fin: f.fin,
    })
    if (fallo) {
      setError('No se pudo crear. Comprueba que no se solapa con otro periodo.')
      return
    }
    setError('')
    setF({ nombre: '', inicio: '', fin: '' })
    await cargar()
  }

  return (
    <section className="flex max-w-xl flex-col gap-6">
      <h1 className="text-3xl font-bold">Periodos</h1>
      <p className="text-tinta-suave">
        Cada periodo va de septiembre a agosto, y agosto queda libre. Al crearlo se generan las
        sesiones de todas las clases y las matrículas abiertas continúan solas.
      </p>
      <form onSubmit={crear} className="flex flex-col gap-3" noValidate>
        <Campo
          id="nombre"
          etiqueta="Nombre"
          placeholder="2026-2027"
          value={f.nombre}
          onChange={(e) => setF({ ...f, nombre: e.target.value })}
        />
        <Campo
          id="inicio"
          etiqueta="Inicio"
          type="date"
          value={f.inicio}
          onChange={(e) => setF({ ...f, inicio: e.target.value })}
        />
        <Campo
          id="fin"
          etiqueta="Fin"
          type="date"
          value={f.fin}
          error={error}
          onChange={(e) => setF({ ...f, fin: e.target.value })}
        />
        <Button type="submit" variant="primary" className="min-h-11 self-start">
          Crear periodo
        </Button>
      </form>
      {lista && lista.length === 0 ? (
        <p className="text-tinta-suave">
          Aún no hay periodos. Crea el primero para generar sesiones.
        </p>
      ) : (
        <Tabla
          columnas={['Periodo', 'Inicio', 'Fin']}
          rejilla="sm:grid-cols-[minmax(0,2fr)_1fr_1fr]"
        >
          {(lista ?? []).map((p) => (
            <Fila key={p.id}>
              <span className="font-bold">{p.nombre}</span>
              <span className="text-sm text-tinta-suave">{p.inicio}</span>
              <span className="text-sm text-tinta-suave">{p.fin}</span>
            </Fila>
          ))}
        </Tabla>
      )}
    </section>
  )
}
