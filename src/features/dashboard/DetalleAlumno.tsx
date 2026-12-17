import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Button } from '@heroui/react'
import { supabase } from '../../lib/supabase/cliente'
import type { ResumenAlumno } from '../../domain/dashboard'
import { Campo } from '../../ui/Campo'
import { filtrarPorRango, type Rango } from '../../domain/dashboard'
import { seguimientoAusencias } from '../../domain/seguimiento'
import { cargarSeguimiento, type DatosSeguimiento } from '../seguimiento/seguimiento'
import { ListaAusencias } from '../seguimiento/ListaAusencias'

type Falta = { sesion_id: string; fecha: string; concedido: boolean }
type Mov = { id: string; tipo: string; cantidad: number; motivo: string | null; creado_en: string }

const ETIQUETA: Record<string, string> = {
  generado: 'Falta con aviso',
  concedido: 'Concedido',
  devuelto: 'Devuelto',
  usado: 'Recuperación realizada',
  perdido: 'Perdido por no asistir',
  ajuste: 'Ajuste manual',
}
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']

function Dato({ etiqueta, valor }: { etiqueta: string; valor: string | number }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className="text-tinta-suave">{etiqueta}</dt>
      <dd className="font-semibold">{valor}</dd>
    </div>
  )
}

function Bloque({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-2 rounded-xl bg-papel px-4 py-3">
      <h3 className="font-display text-lg font-bold">{titulo}</h3>
      {children}
    </section>
  )
}

export function DetalleAlumno({
  alumno,
  resumen: r,
  periodoId,
  rango,
  onCambio,
}: {
  alumno: { id: string; nombre: string }
  resumen: ResumenAlumno
  periodoId: string
  rango: Rango
  onCambio: () => void
}) {
  const [movs, setMovs] = useState<Mov[]>([])
  const [faltas, setFaltas] = useState<Falta[]>([])
  const [ajuste, setAjuste] = useState({ cantidad: '1', motivo: '' })
  const [error, setError] = useState('')
  const [seg, setSeg] = useState<DatosSeguimiento | null>(null)

  const cargar = useCallback(async () => {
    const m = await supabase
      .from('movimientos_saldo')
      .select('id, tipo, cantidad, motivo, creado_en')
      .eq('alumno_id', alumno.id)
      .eq('periodo_id', periodoId)
      .order('creado_en', { ascending: false })
    setMovs(m.data ?? [])
    setSeg(await cargarSeguimiento(alumno.id, periodoId))
    const a = await supabase
      .from('asistencias')
      .select('sesion_id')
      .eq('alumno_id', alumno.id)
      .eq('tipo', 'regular')
      .eq('estado', 'ausente')
      .eq('con_aviso', false)
    const ids = (a.data ?? []).map((x) => x.sesion_id)
    const ses = ids.length
      ? await supabase.from('sesiones').select('id, fecha').in('id', ids).order('fecha')
      : { data: [] }
    const concedidos = new Map<string, number>()
    const c = await supabase
      .from('movimientos_saldo')
      .select('sesion_id, cantidad')
      .eq('alumno_id', alumno.id)
      .eq('tipo', 'concedido')
    for (const x of c.data ?? []) {
      if (x.sesion_id) concedidos.set(x.sesion_id, (concedidos.get(x.sesion_id) ?? 0) + x.cantidad)
    }
    setFaltas(
      (ses.data ?? []).map((s) => ({
        sesion_id: s.id,
        fecha: s.fecha,
        concedido: (concedidos.get(s.id) ?? 0) > 0,
      })),
    )
  }, [alumno.id, periodoId])
  useEffect(() => {
    void cargar()
  }, [cargar])

  async function ajustar(e: FormEvent) {
    e.preventDefault()
    const cantidad = Number(ajuste.cantidad)
    if (!Number.isInteger(cantidad) || cantidad === 0) {
      setError('La cantidad debe ser un número entero distinto de 0.')
      return
    }
    if (!ajuste.motivo.trim()) {
      setError('Indica el motivo del ajuste.')
      return
    }
    const { error: fallo } = await supabase.rpc('ajustar_saldo', {
      p_alumno: alumno.id,
      p_periodo: periodoId,
      p_cantidad: cantidad,
      p_motivo: ajuste.motivo,
    })
    setError(fallo ? 'No se pudo guardar el ajuste.' : '')
    if (!fallo) {
      setAjuste({ cantidad: '1', motivo: '' })
      await cargar()
      onCambio()
    }
  }

  async function conceder(f: Falta) {
    const { error: fallo } = f.concedido
      ? await supabase.rpc('deshacer_concesion', { p_sesion: f.sesion_id, p_alumno: alumno.id })
      : await supabase.rpc('conceder_recuperable', {
          p_sesion: f.sesion_id,
          p_alumno: alumno.id,
          p_motivo: '',
        })
    setError(fallo ? 'No se pudo guardar.' : '')
    await cargar()
    onCambio()
  }

  const ausencias = seg
    ? seguimientoAusencias(
        filtrarPorRango(seg.seguimiento, rango.desde, rango.hasta),
        seg.concesiones,
      )
    : []
  const maxMes = Math.max(1, ...r.meses.map((m) => m.suscritas))
  return (
    <div className="grid gap-3 border-t border-linea p-3 sm:grid-cols-2">
      <Bloque titulo="Asistencia">
        <dl className="flex flex-col gap-1">
          <Dato etiqueta="Clases suscritas" valor={r.suscritas} />
          <Dato etiqueta="Clases asistidas" valor={r.asistidas} />
          <Dato
            etiqueta="Porcentaje"
            valor={r.porcentaje === null ? 'Sin datos' : `${Math.round(r.porcentaje)} %`}
          />
        </dl>
      </Bloque>
      <Bloque titulo="Ausencias">
        <dl className="flex flex-col gap-1">
          <Dato etiqueta="Con aviso" valor={r.ausenciasConAviso} />
          <Dato etiqueta="Sin aviso" valor={r.ausenciasSinAviso} />
        </dl>
      </Bloque>
      <Bloque titulo="Recuperables">
        <dl className="flex flex-col gap-1">
          <Dato etiqueta="Generados" valor={r.generados} />
          <Dato etiqueta="Usados" valor={r.usados} />
          <Dato etiqueta="Recuperaciones realizadas" valor={r.recuperacionesRealizadas} />
          <Dato etiqueta="Recuperaciones pendientes" valor={r.saldo} />
        </dl>
        {r.saldoNegativo ? (
          <p role="alert" className="text-sm font-semibold text-error">
            Recuperaciones pendientes en negativo: una corrección de lista afectó a un recuperable
            ya gastado. Revisa si hace falta un ajuste.
          </p>
        ) : null}
      </Bloque>
      <Bloque titulo="Mes a mes">
        <ul className="flex flex-col gap-1.5">
          {r.meses.map((m) => (
            <li key={m.mes} className="flex items-center gap-2 text-sm">
              <span className="w-9 text-tinta-suave">{MESES[Number(m.mes.slice(5)) - 1]}</span>
              <span className="h-2.5 flex-1 rounded-full bg-linea" aria-hidden="true">
                <span
                  className="block h-full rounded-full bg-profesor"
                  style={{ width: `${(m.asistidas / maxMes) * 100}%` }}
                />
              </span>
              <span className="w-24 text-right">
                {m.asistidas}/{m.suscritas}
                {m.recuperaciones ? ` +${m.recuperaciones} rec.` : ''}
              </span>
            </li>
          ))}
        </ul>
      </Bloque>

      <div className="flex flex-col gap-4 sm:col-span-2">
        <Bloque titulo="Historial de movimientos">
          {movs.length === 0 ? (
            <p className="text-sm text-tinta-suave">Sin movimientos en este periodo.</p>
          ) : (
            <ul className="flex flex-col gap-1 text-sm">
              {movs.map((m) => (
                <li key={m.id} className="flex justify-between gap-3">
                  <span>
                    {ETIQUETA[m.tipo] ?? m.tipo}
                    {m.motivo ? ` · ${m.motivo}` : ''}
                    <span className="text-tinta-suave">
                      {' '}
                      ·{' '}
                      {new Date(m.creado_en).toLocaleDateString('es-ES', {
                        timeZone: 'Europe/Madrid',
                      })}
                    </span>
                  </span>
                  <span className="font-semibold">{m.cantidad}</span>
                </li>
              ))}
            </ul>
          )}
        </Bloque>

        <Bloque titulo="Seguimiento de ausencias">
          <ListaAusencias ausencias={ausencias} />
        </Bloque>

        {faltas.length > 0 ? (
          <Bloque titulo="Faltas sin aviso">
            <ul className="flex flex-col gap-2">
              {faltas.map((f) => (
                <li key={f.sesion_id} className="flex flex-wrap items-center justify-between gap-2">
                  <span>{f.fecha.split('-').reverse().join('/')}</span>
                  <Button size="sm" variant="outline" onPress={() => void conceder(f)}>
                    {f.concedido ? 'Deshacer concesión' : 'Conceder recuperable'}
                  </Button>
                </li>
              ))}
            </ul>
          </Bloque>
        ) : null}

        <form
          onSubmit={(e) => void ajustar(e)}
          className="flex flex-col gap-3 rounded-xl bg-papel px-4 py-3"
        >
          <h3 className="font-display text-lg font-bold">Ajustar recuperaciones pendientes</h3>
          <Campo
            id={`aj-cant-${alumno.id}`}
            etiqueta="Cantidad (negativa para restar)"
            type="number"
            value={ajuste.cantidad}
            onChange={(e) => setAjuste({ ...ajuste, cantidad: e.target.value })}
          />
          <Campo
            id={`aj-mot-${alumno.id}`}
            etiqueta="Motivo"
            value={ajuste.motivo}
            onChange={(e) => setAjuste({ ...ajuste, motivo: e.target.value })}
          />
          {error ? (
            <p role="alert" className="text-sm font-semibold text-error">
              {error}
            </p>
          ) : null}
          <Button type="submit" variant="outline" className="self-start">
            Guardar ajuste
          </Button>
        </form>
      </div>
    </div>
  )
}
