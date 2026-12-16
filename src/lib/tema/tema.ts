export type Tema = 'claro' | 'oscuro'

/** Clave de localStorage; la lee también el script de index.html. */
export const CLAVE_TEMA = 'tema'
const CAMBIO = 'tema-cambiado'
const CONSULTA = '(prefers-color-scheme: dark)'

/** Manda lo que eligió la persona; si no ha elegido, el sistema. */
export function resolverTema(guardado: string | null, sistemaOscuro: boolean): Tema {
  if (guardado === 'claro' || guardado === 'oscuro') return guardado
  return sistemaOscuro ? 'oscuro' : 'claro'
}

export function temaActual(): Tema {
  return document.documentElement.classList.contains('dark') ? 'oscuro' : 'claro'
}

function aplicarTema(tema: Tema) {
  const raiz = document.documentElement
  raiz.classList.toggle('dark', tema === 'oscuro')
  raiz.dataset.theme = tema === 'oscuro' ? 'dark' : 'light'
  window.dispatchEvent(new Event(CAMBIO))
}

export function elegirTema(tema: Tema) {
  try {
    localStorage.setItem(CLAVE_TEMA, tema)
  } catch {
    // Sin almacenamiento (modo privado): el tema dura lo que la pestaña.
  }
  aplicarTema(tema)
}

function guardado(): string | null {
  try {
    return localStorage.getItem(CLAVE_TEMA)
  } catch {
    return null
  }
}

/** Avisa de cada cambio de tema y sigue al sistema mientras no haya elección guardada. */
export function suscribirTema(avisar: () => void): () => void {
  const sistema = window.matchMedia?.(CONSULTA)
  const alCambiarSistema = () => {
    if (!guardado()) aplicarTema(resolverTema(null, sistema.matches))
  }
  window.addEventListener(CAMBIO, avisar)
  sistema?.addEventListener('change', alCambiarSistema)
  return () => {
    window.removeEventListener(CAMBIO, avisar)
    sistema?.removeEventListener('change', alCambiarSistema)
  }
}
