import { useSyncExternalStore } from 'react'
import { elegirTema, suscribirTema, temaActual } from '../lib/tema/tema'

export function BotonTema({ className = '' }: { className?: string }) {
  const tema = useSyncExternalStore(suscribirTema, temaActual)
  const oscuro = tema === 'oscuro'
  return (
    <button
      type="button"
      onClick={() => elegirTema(oscuro ? 'claro' : 'oscuro')}
      className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-tinta-suave hover:bg-papel hover:text-tinta ${className}`}
    >
      <svg
        viewBox="0 0 24 24"
        className="size-5"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        {oscuro ? (
          <path d="M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
        ) : (
          <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z" />
        )}
      </svg>
      {oscuro ? 'Modo claro' : 'Modo oscuro'}
    </button>
  )
}
