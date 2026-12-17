import { Button } from '@heroui/react'
import { useState } from 'react'
import { DURACION, diasDeSemana, lunesDe, minutos, solapes, sumarDias } from '../domain/calendario'
import { hoyMadrid } from '../lib/supabase/rpc'
import { InsigniaForma } from './InsigniaForma'
import type { Forma } from '../domain/formas'

export type EventoCalendario = {
  id: string
  fecha: string
  hora: string
  titulo: string
  forma?: Forma | null
  /** `cancelada` y `festivo` se pintan atenuados y tachados. */
  estado: 'normal' | 'cancelada' | 'festivo'
}

export type FestivoCalendario = { fecha: string; nombre: string | null }

const ALTO = 56 // px por hora
const DIAS_CORTOS = ['L', 'M', 'X', 'J', 'V', 'S', 'D']
const DIAS_LARGOS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo']

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']
const etiquetaSemana = (lunes: string) => {
  const dom = sumarDias(lunes, 6)
  const f = (x: string) => `${Number(x.slice(8))} ${MESES[Number(x.slice(5, 7)) - 1]}`
  return `${f(lunes)} – ${f(dom)} ${dom.slice(0, 4)}`
}

/**
 * Calendario semanal de lunes a domingo (spec 011). Cada evento es un bloque en su día y hora, de altura fija.
 * En móvil se ve un día a la vez. La semana la controla quien lo usa (`lunes` y `onSemana`).
 */
export function CalendarioSemanal({
  lunes,
  onSemana,
  eventos,
  festivos = [],
  onElegir,
  hoy = hoyMadrid(),
}: {
  lunes: string
  onSemana: (lunes: string) => void
  eventos: EventoCalendario[]
  festivos?: FestivoCalendario[]
  onElegir?: (id: string) => void
  hoy?: string
}) {
  const dias = diasDeSemana(lunes)
  const [elegido, setElegido] = useState<string | null>(null)
  const diaMovil = elegido && dias.includes(elegido) ? elegido : dias.includes(hoy) ? hoy : dias[0]

  const horas = eventos.map((e) => Math.floor(minutos(e.hora) / 60))
  const ini = horas.length ? Math.max(0, Math.min(...horas) - 1) : 16
  const fin = horas.length ? Math.min(24, Math.max(...horas) + 2) : 21
  const alto = (fin - ini) * ALTO
  const festivoDe = (f: string) => festivos.find((x) => x.fecha === f)

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" variant="secondary" onPress={() => onSemana(sumarDias(lunes, -7))}>
          Semana anterior
        </Button>
        <Button size="sm" variant="secondary" onPress={() => onSemana(lunesDe(hoy))}>
          Hoy
        </Button>
        <Button size="sm" variant="secondary" onPress={() => onSemana(sumarDias(lunes, 7))}>
          Semana siguiente
        </Button>
        <p className="ml-auto text-sm font-bold text-tinta-suave" aria-live="polite">
          {etiquetaSemana(lunes)}
        </p>
      </div>

      <div className="flex gap-1 sm:hidden" role="group" aria-label="Día de la semana">
        {dias.map((d, i) => (
          <button
            key={d}
            type="button"
            aria-pressed={d === diaMovil}
            onClick={() => setElegido(d)}
            className={`flex min-h-11 flex-1 flex-col items-center justify-center rounded-lg text-xs font-bold ${
              d === diaMovil ? 'bg-acento text-white' : 'bg-superficie text-tinta-suave'
            } ${d === hoy && d !== diaMovil ? 'ring-1 ring-acento' : ''}`}
          >
            <span>{DIAS_CORTOS[i]}</span>
            <span>{Number(d.slice(8))}</span>
          </button>
        ))}
      </div>

      <div
        role="grid"
        aria-label="Calendario semanal"
        className="grid grid-cols-[2.5rem_minmax(0,1fr)] overflow-hidden rounded-2xl border border-linea bg-superficie sm:grid-cols-[2.5rem_repeat(7,minmax(0,1fr))]"
      >
        <div className="border-b border-linea" />
        {dias.map((d, i) => {
          const fes = festivoDe(d)
          return (
            <div
              key={d}
              role="columnheader"
              className={`flex-col items-center gap-0.5 border-b border-l border-linea px-1 py-2 text-center ${
                d === diaMovil ? 'flex' : 'hidden sm:flex'
              } ${d === hoy ? 'bg-acento-suave' : ''}`}
            >
              <span className="text-xs font-bold uppercase text-tinta-suave">
                {DIAS_LARGOS[i].slice(0, 3)}
              </span>
              <span className={`text-lg font-bold ${d === hoy ? 'text-acento' : ''}`}>
                {Number(d.slice(8))}
                {d === hoy ? <span className="sr-only"> (hoy)</span> : null}
              </span>
              {fes ? (
                <span
                  className="truncate text-[0.65rem] font-bold text-tinta-suave"
                  title={fes.nombre ?? 'Festivo'}
                >
                  {fes.nombre ?? 'Festivo'}
                </span>
              ) : null}
            </div>
          )
        })}

        <div className="relative" style={{ height: alto }} aria-hidden="true">
          {Array.from({ length: fin - ini }, (_, k) => (
            <span
              key={k}
              className="absolute right-1 -translate-y-1/2 text-[0.65rem] text-tinta-suave"
              style={{ top: k * ALTO + (k === 0 ? 8 : 0) }}
            >
              {String(ini + k).padStart(2, '0')}:00
            </span>
          ))}
        </div>
        {dias.map((d) => {
          const delDia = solapes(eventos.filter((e) => e.fecha === d))
          return (
            <div
              key={d}
              role="gridcell"
              className={`relative border-l border-linea ${d === diaMovil ? 'block' : 'hidden sm:block'} ${
                festivoDe(d) ? 'bg-papel' : ''
              }`}
              style={{
                height: alto,
                backgroundImage: `repeating-linear-gradient(to bottom, transparent 0, transparent ${ALTO - 1}px, var(--color-linea) ${ALTO - 1}px, var(--color-linea) ${ALTO}px)`,
              }}
            >
              {delDia.map((e) => {
                const atenuado = e.estado !== 'normal'
                return (
                  <button
                    key={e.id}
                    type="button"
                    aria-label={`${e.hora} ${e.titulo}${atenuado ? ` (${e.estado})` : ''}`}
                    onClick={() => onElegir?.(e.id)}
                    className={`absolute flex flex-col items-start gap-0.5 overflow-hidden rounded-lg border px-1.5 py-1 text-left text-xs leading-tight transition-colors ${
                      atenuado
                        ? 'border-linea bg-papel text-tinta-suave line-through'
                        : 'border-acento/40 bg-acento-suave text-tinta hover:border-acento'
                    }`}
                    style={{
                      top: ((minutos(e.hora) - ini * 60) / 60) * ALTO + 1,
                      height: (DURACION / 60) * ALTO - 3,
                      left: `calc(${(e.col / e.cols) * 100}% + 2px)`,
                      width: `calc(${100 / e.cols}% - 4px)`,
                    }}
                  >
                    <span className="font-bold">{e.hora}</span>
                    <span className="line-clamp-2 break-words">{e.titulo}</span>
                    {e.forma ? <InsigniaForma forma={e.forma} /> : null}
                  </button>
                )
              })}
            </div>
          )
        })}
      </div>
    </div>
  )
}
