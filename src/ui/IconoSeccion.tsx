export type Icono =
  | 'inicio'
  | 'lista'
  | 'reportes'
  | 'personas'
  | 'academias'
  | 'clases'
  | 'dashboard'
  | 'alumnos'
  | 'festivos'
  | 'pruebas'
  | 'periodos'
  | 'asistencia'
  | 'recuperar'
  | 'niveles'
  | 'ajustes'

const TRAZOS: Record<Icono, string[]> = {
  inicio: ['M3 10.5 12 3l9 7.5', 'M5 9.5V21h14V9.5', 'M10 21v-6h4v6'],
  lista: [
    'M9 6h11',
    'M9 12h11',
    'M9 18h11',
    'm3.5 6 1.5 1.5L7.5 5',
    'm3.5 12 1.5 1.5 2.5-2.5',
    'm3.5 18 1.5 1.5 2.5-2.5',
  ],
  reportes: ['M14 3H6v18h12V7z', 'M14 3v4h4', 'M9 13h6', 'M9 17h6'],
  personas: [
    'M16 20v-1.5a3.5 3.5 0 0 0-3.5-3.5h-5A3.5 3.5 0 0 0 4 18.5V20',
    'M10 11.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7',
    'M20 20v-1.5a3.5 3.5 0 0 0-2.5-3.3',
    'M15.5 4.6a3.5 3.5 0 0 1 0 6.8',
  ],
  academias: ['M3 21h18', 'M5 21V10', 'M19 21V10', 'M9 21v-6h6v6', 'M2 10 12 4l10 6'],
  clases: ['M4 6h16v14H4z', 'M4 10h16', 'M8 3v4', 'M16 3v4'],
  dashboard: ['M4 20V10', 'M10 20V4', 'M16 20v-7', 'M22 20H2'],
  alumnos: ['M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8', 'M4 21a8 8 0 0 1 16 0'],
  festivos: ['M4 6h16v14H4z', 'M4 10h16', 'M8 3v4', 'M16 3v4', 'm9.5 13.5 5 5', 'm14.5 13.5-5 5'],
  pruebas: ['M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.5 6.6 19.5l1.2-6-4.5-4.2 6.1-.7z'],
  periodos: ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18', 'M12 7v5l3 2'],
  asistencia: ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18', 'm8 12 3 3 5-6'],
  recuperar: ['M3 12a9 9 0 1 0 3-6.7', 'M3 4v5h5'],
  niveles: ['M12 14a5 5 0 1 0 0-10 5 5 0 0 0 0 10', 'M8.5 13.5 7 21l5-3 5 3-1.5-7.5'],
  ajustes: [
    'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6',
    'M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z',
  ],
}

export function IconoSeccion({
  icono,
  className = 'size-5',
}: {
  icono: Icono
  className?: string
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {TRAZOS[icono].map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  )
}
