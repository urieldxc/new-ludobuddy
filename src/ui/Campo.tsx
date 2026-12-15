import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from 'react'

type Base = { etiqueta: string; error?: string; ayuda?: string }

export function Campo({
  etiqueta,
  error,
  ayuda,
  id,
  ...props
}: Base & InputHTMLAttributes<HTMLInputElement> & { id: string }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-semibold">
        {etiqueta}
      </label>
      <input
        id={id}
        className="campo"
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        {...props}
      />
      {ayuda && !error ? <p className="text-sm text-tinta-suave">{ayuda}</p> : null}
      {error ? (
        <p id={`${id}-error`} className="text-sm text-error">
          {error}
        </p>
      ) : null}
    </div>
  )
}

export function Seleccion({
  etiqueta,
  error,
  id,
  children,
  ...props
}: Base & SelectHTMLAttributes<HTMLSelectElement> & { id: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-semibold">
        {etiqueta}
      </label>
      <select
        id={id}
        className="campo"
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        {...props}
      >
        {children}
      </select>
      {error ? (
        <p id={`${id}-error`} className="text-sm text-error">
          {error}
        </p>
      ) : null}
    </div>
  )
}
