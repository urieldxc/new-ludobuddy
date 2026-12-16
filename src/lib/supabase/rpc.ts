/** Los tipos generados marcan como `string` los argumentos que la función SQL admite como null. */
export const NULO = null as unknown as string

export const hoyMadrid = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Madrid' })

export const DIAS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo']
