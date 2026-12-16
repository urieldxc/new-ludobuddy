import { Etiqueta, Fila, Tabla } from '../../ui/Tabla'
import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Button } from '@heroui/react'
import { supabase } from '../../lib/supabase/cliente'
import { Campo } from '../../ui/Campo'

type Academia = { id: string; nombre: string; ciudad: string | null; activa: boolean }

export function Academias() {
  const [lista, setLista] = useState<Academia[] | null>(null)
  const [nombre, setNombre] = useState('')
  const [ciudad, setCiudad] = useState('')
  const [error, setError] = useState('')

  const cargar = useCallback(async () => {
    const { data } = await supabase
      .from('academias')
      .select('id, nombre, ciudad, activa')
      .order('nombre')
    setLista(data ?? [])
  }, [])
  useEffect(() => {
    void cargar()
  }, [cargar])

  async function crear(e: FormEvent) {
    e.preventDefault()
    if (!nombre.trim() || !ciudad.trim()) {
      setError('Escribe el nombre y la ciudad de la academia.')
      return
    }
    const { error: fallo } = await supabase.rpc('crear_academia', {
      p_nombre: nombre,
      p_ciudad: ciudad,
    })
    if (fallo) setError('No se pudo crear la academia.')
    else {
      setError('')
      setNombre('')
      setCiudad('')
      await cargar()
    }
  }

  async function activar(a: Academia, activa: boolean) {
    await supabase.rpc('activar_academia', { p_id: a.id, p_activa: activa })
    await cargar()
  }

  return (
    <section className="flex max-w-xl flex-col gap-6">
      <h1 className="text-3xl font-bold">Academias</h1>
      <form onSubmit={crear} className="flex flex-col gap-3" noValidate>
        <Campo
          id="nombre"
          etiqueta="Nombre de la academia"
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
        />
        <Campo
          id="ciudad"
          etiqueta="Ciudad"
          value={ciudad}
          error={error}
          onChange={(e) => setCiudad(e.target.value)}
        />
        <Button type="submit" variant="primary" className="min-h-11 self-start">
          Crear academia
        </Button>
      </form>
      {lista && lista.length === 0 ? (
        <p className="text-tinta-suave">
          Aún no hay academias. Crea la primera para que los Deans puedan registrarse.
        </p>
      ) : (
        <Tabla
          columnas={['Academia', 'Ciudad', 'Estado', '']}
          rejilla="sm:grid-cols-[minmax(0,2fr)_1fr_8rem_7rem]"
        >
          {(lista ?? []).map((a) => (
            <Fila key={a.id}>
              <span className="truncate font-bold">{a.nombre}</span>
              <span className="truncate text-sm text-tinta-suave">{a.ciudad ?? 'Sin ciudad'}</span>
              <Etiqueta tono={a.activa ? 'verde' : 'gris'}>
                {a.activa ? 'Activa' : 'Desactivada'}
              </Etiqueta>
              <span className="sm:justify-self-end">
                <Button size="sm" variant="outline" onPress={() => void activar(a, !a.activa)}>
                  {a.activa ? 'Desactivar' : 'Activar'}
                </Button>
              </span>
            </Fila>
          ))}
        </Tabla>
      )}
    </section>
  )
}
