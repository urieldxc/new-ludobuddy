import type { DocumentoPdf } from '../../domain/pdf'

function descargar(blob: Blob, nombre: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = nombre
  document.body.appendChild(a)
  a.click()
  a.remove()
  // El archivo no se guarda en la app (R7): se libera en cuanto se ha descargado.
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

/** Descarga un CSV generado en el navegador. */
export function descargarCsv(nombre: string, csv: string) {
  descargar(new Blob([csv], { type: 'text/csv;charset=utf-8' }), nombre)
}

/** Descarga un PDF. La librería pesada se carga solo al pulsar el botón. */
export async function descargarPdf(nombre: string, documento: DocumentoPdf) {
  const [pdfMake, fuentes] = await Promise.all([
    import('pdfmake/build/pdfmake'),
    import('pdfmake/build/vfs_fonts'),
  ])
  const motor = (pdfMake as unknown as { default?: typeof pdfMake }).default ?? pdfMake
  const vfs = (fuentes as unknown as { default?: Record<string, string> }).default ?? fuentes
  motor.addVirtualFileSystem(vfs as never)
  const blob = await motor.createPdf(documento as never).getBlob()
  descargar(blob, nombre)
}
