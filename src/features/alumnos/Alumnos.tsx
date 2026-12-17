import { Fragment, useCallback, useEffect, useMemo, useState } from 'react'
import { Button } from '@heroui/react'
import { supabase } from '../../lib/supabase/cliente'
import { useAuth } from '../../lib/auth/contexto'
import { hoyMadrid } from '../../lib/supabase/rpc'
import { Avatar } from '../../ui/Avatar'
import { NivelAlumno } from '../../ui/InsigniaForma'
import { Etiqueta, Fila, Tabla } from '../../ui/Tabla'
import { useAcademia } from '../../ui/useAcademia'
import { useNiveles } from '../../lib/niveles/useNiveles'
import { filtrarPersonas, type FiltroPersonas } from '../../domain/personas'
import { BarraFiltros } from '../personas/BarraFiltros'
import { CargaCsv } from './CargaCsv'
import { FichaAlumno } from './FichaAlumno'

type Alumno = { id: string; nombre: string; estado: string; academia_id: string | null }
type Clase = { id: string; nombre: string; dia: number; hora: string }
type Matricula = { alumno_id: string; clase_id: string }
type Ajustes = { alumno_id: string; ludosport_plus: boolean; federado: boolean }

const ETIQUETA_ESTADO: Record<string, string> = {
  activo: 'Activa',
  desactivado: 'Desactivada',
  rechazado: 'Rechazada',
}

/** Pestaña Alumnos: todos los alumnos de la academia; cada uno se abre en su ficha (spec 010, R6 y R12). */
export function Alumnos() {
  const { perfil } = useAuth()
  const { academiaId, selector } = useAcademia()
  const [alumnos, setAlumnos] = useState<Alumno[]>([])
  const [clases, setClases] = useState<Clase[]>([])
  const [matriculas, setMatriculas] = useState<Matricula[]>([])
  const [ajustes, setAjustes] = useState<Ajustes[]>([])
  const [periodoId, setPeriodoId] = useState('')
  const [academias, setAcademias] = useState<{ id: string; nombre: string }[]>([])
  const [error, setError] = useState('')
  const [filtro, setFiltro] = useState<FiltroPersonas>({})
  const [abierto, setAbierto] = useState<string | null>(null)
  const [importando, setImportando] = useState(false)
  const { niveles, recargar: recargarNiveles } = useNiveles()

  const cargar = useCallback(async () => {
    if (!academiaId) return
    const hoy = hoyMadrid()
    const [a, c, p] = await Promise.all([
      supabase
        .from('perfiles')
        .select('id, nombre, estado, academia_id')
        .eq('rol', 'alumno')
        .neq('estado', 'pendiente')
        .eq('academia_id', academiaId)
        .order('nombre'),
      supabase
        .from('clases')
        .select('id, nombre, dia, hora')
        .eq('academia_id', academiaId)
        .eq('activa', true)
        .order('dia')
        .order('hora'),
      supabase.from('periodos').select('id').lte('inicio', hoy).gte('fin', hoy).maybeSingle(),
    ])
    const lista = a.data ?? []
    setAlumnos(lista)
    setClases(c.data ?? [])
    setPeriodoId(p.data?.id ?? '')
    const ids = lista.map((x) => x.id)
    if (ids.length) {
      const [m, aj] = await Promise.all([
        supabase
          .from('matriculas')
          .select('alumno_id, clase_id')
          .in('alumno_id', ids)
          .is('hasta', null),
        p.data
          ? supabase
              .from('alumno_periodo')
              .select('alumno_id, ludosport_plus, federado')
              .eq('periodo_id', p.data.id)
              .in('alumno_id', ids)
          : Promise.resolve({ data: [] as Ajustes[] }),
      ])
      setMatriculas(m.data ?? [])
      setAjustes(aj.data ?? [])
    } else {
      setMatriculas([])
      setAjustes([])
    }
    if (perfil?.rol === 'rector') {
      const ac = await supabase
        .from('academias')
        .select('id, nombre')
        .eq('activa', true)
        .order('nombre')
      setAcademias(ac.data ?? [])
    }
  }, [academiaId, perfil?.rol])
  useEffect(() => {
    void cargar()
  }, [cargar])

  async function cuenta(nombre: 'desactivar_cuenta' | 'reactivar_cuenta', id: string) {
    const { error: fallo } = await supabase.rpc(nombre, { p_id: id })
    setError(fallo ? 'No se pudo completar la acción.' : '')
    await cargar()
    recargarNiveles()
  }

  const visibles = useMemo(() => filtrarPersonas(alumnos, filtro), [alumnos, filtro])

  return (
    <section className="flex max-w-4xl flex-col gap-6">
      {selector}
      {error ? (
        <p role="alert" className="font-semibold text-error">
          {error}
        </p>
      ) : null}
      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-0 flex-1">
          <BarraFiltros filtro={filtro} onCambio={setFiltro} />
        </div>
        <Button
          variant="secondary"
          className="min-h-11"
          aria-expanded={importando}
          onPress={() => setImportando((v) => !v)}
        >
          {importando ? 'Cerrar importación' : 'Importar CSV'}
        </Button>
      </div>
      {importando && academiaId ? (
        <CargaCsv
          academiaId={academiaId}
          clases={clases.map((c) => c.nombre)}
          onImportado={() => void cargar()}
        />
      ) : null}
      {alumnos.length > 0 ? (
        <p className="-mb-3 text-sm text-tinta-suave">
          {visibles.length === alumnos.length
            ? `${alumnos.length} ${alumnos.length === 1 ? 'alumno' : 'alumnos'}`
            : `${visibles.length} de ${alumnos.length} alumnos`}
        </p>
      ) : null}
      {alumnos.length === 0 ? (
        <p className="text-tinta-suave">No hay alumnos en esta academia.</p>
      ) : visibles.length === 0 ? (
        <p className="text-tinta-suave">Ningún alumno coincide con la búsqueda.</p>
      ) : (
        <Tabla
          columnas={['Alumno', 'Nivel', 'Estado', '']}
          rejilla="sm:grid-cols-[minmax(0,1.4fr)_minmax(0,2fr)_6rem_15rem]"
        >
          {visibles.map((al) => {
            const nivel = niveles.get(al.id)
            return (
              <Fragment key={al.id}>
                <Fila>
                  <span className="flex min-w-0 items-center gap-3">
                    <Avatar nombre={al.nombre} rol="alumno" className="size-9" />
                    <span className="truncate font-bold">{al.nombre}</span>
                  </span>
                  {nivel ? (
                    <NivelAlumno formas={nivel.formas} rango={nivel.rango} />
                  ) : (
                    <span className="text-sm text-tinta-suave">—</span>
                  )}
                  <Etiqueta tono={al.estado === 'activo' ? 'verde' : 'gris'}>
                    {ETIQUETA_ESTADO[al.estado] ?? al.estado}
                  </Etiqueta>
                  <span className="flex gap-2 sm:justify-self-end">
                    <Button
                      size="sm"
                      variant="secondary"
                      aria-expanded={abierto === al.id}
                      onPress={() => setAbierto(abierto === al.id ? null : al.id)}
                    >
                      {abierto === al.id ? 'Cerrar ficha' : 'Ficha'}
                    </Button>
                    {al.estado === 'activo' ? (
                      <Button
                        size="sm"
                        variant="outline"
                        onPress={() => void cuenta('desactivar_cuenta', al.id)}
                      >
                        Desactivar
                      </Button>
                    ) : null}
                    {al.estado === 'desactivado' ? (
                      <Button
                        size="sm"
                        variant="outline"
                        onPress={() => void cuenta('reactivar_cuenta', al.id)}
                      >
                        Reactivar
                      </Button>
                    ) : null}
                  </span>
                </Fila>
                {abierto === al.id ? (
                  <li>
                    <FichaAlumno
                      alumno={{ id: al.id, nombre: al.nombre }}
                      nivel={nivel}
                      clases={clases}
                      matriculas={matriculas.filter((m) => m.alumno_id === al.id)}
                      periodoId={periodoId}
                      ajustes={ajustes.find((x) => x.alumno_id === al.id)}
                      esRector={perfil?.rol === 'rector'}
                      academias={academias}
                      academiaActualId={academiaId}
                      onCambio={() => void cargar()}
                      onNivelCambiado={recargarNiveles}
                    />
                  </li>
                ) : null}
              </Fragment>
            )
          })}
        </Tabla>
      )}
    </section>
  )
}
