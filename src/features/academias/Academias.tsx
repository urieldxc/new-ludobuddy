import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Button } from '@heroui/react'
import { supabase } from '../../lib/supabase/cliente'
import { Campo } from '../../ui/Campo'

type Academia = { id: string; nombre: string }

export function Academias() {
  const [lista, setLista] = useState<Academia[] | null>(null)
  const [nombre, setNombre] = useState('')
  const [error, setError] = useState('')

  const cargar = useCallback(async () => {
    const { data } = await supabase.from('academias').select('id, nombre').order('nombre')
    setLista(data ?? [])
  }, [])
  useEffect(() => {
    void cargar()
  }, [cargar])

  async function crear(e: FormEvent) {
    e.preventDefault()
    if (!nombre.trim()) {
      setError('Escribe el nombre de la academia.')
      return
    }
    const { error: fallo } = await supabase.from('academias').insert({ nombre: nombre.trim() })
    if (fallo) setError('No se pudo crear la academia.')
    else {
      setError('')
      setNombre('')
      await cargar()
    }
  }

  return (
    <section className="flex max-w-xl flex-col gap-6">
      <h1 className="text-3xl font-bold">Academias</h1>
      <form onSubmit={crear} className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="flex-1">
          <Campo
            id="nombre"
            etiqueta="Nueva academia"
            value={nombre}
            error={error}
            onChange={(e) => setNombre(e.target.value)}
          />
        </div>
        <Button type="submit" variant="primary" className="min-h-11">
          Crear academia
        </Button>
      </form>
      {lista && lista.length === 0 ? (
        <p className="text-tinta-suave">
          Aún no hay academias. Crea la primera para que los Deans puedan registrarse.
        </p>
      ) : (
        <ul className="flex flex-col gap-2">
          {(lista ?? []).map((a) => (
            <li key={a.id} className="rounded-lg bg-white px-4 py-3 font-semibold">
              {a.nombre}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
