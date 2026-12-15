import { PLAZO_AVISO_HORAS, ZONA_HORARIA } from '../../domain/constantes'

const formato = new Intl.DateTimeFormat('en-GB', {
  timeZone: ZONA_HORARIA,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
})

/** Diferencia (ms) entre la hora de pared de Madrid y UTC en el instante dado. */
function desfaseMadrid(instante: number): number {
  const p = Object.fromEntries(
    formato.formatToParts(new Date(instante)).map((x) => [x.type, Number(x.value)]),
  )
  const comoUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second)
  return comoUtc - instante
}

/** Convierte una fecha (AAAA-MM-DD) y hora (HH:mm) de pared de Madrid en un instante UTC. */
export function instanteMadrid(fecha: string, hora: string): Date {
  const [y, mo, d] = fecha.split('-').map(Number)
  const [h, mi] = hora.split(':').map(Number)
  const comoUtc = Date.UTC(y, mo - 1, d, h, mi)
  let instante = comoUtc - desfaseMadrid(comoUtc)
  // Segunda pasada por si el desfase cambia entre la estimación y el instante real (horario de verano).
  instante = comoUtc - desfaseMadrid(instante)
  return new Date(instante)
}

export interface InicioSesion {
  fecha: string
  hora: string
}

/** El alumno puede avisar hasta `PLAZO_AVISO_HORAS` antes del inicio, inclusive (RN25). */
export function puedeAvisar(sesion: InicioSesion, ahora: Date): boolean {
  const limite = instanteMadrid(sesion.fecha, sesion.hora).getTime() - PLAZO_AVISO_HORAS * 3_600_000
  return ahora.getTime() <= limite
}
