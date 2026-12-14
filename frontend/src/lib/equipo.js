export const EQUIPO = [{ nombre: 'Lucas Acosta' }, { nombre: 'Fermín Lavin' }, { nombre: 'Mauricio Matos' }]

export const HISTORIA_EQUIPO =
  'SafeGuard nació como nuestro trabajo final de la carrera de Analista de Sistemas, acá en Argentina, con una idea simple: que cualquiera pueda saber si algo es una estafa antes de tocarlo, y que las organizaciones entrenen a su equipo sin retos ni escraches.'

export function personasDelEquipo(equipo = EQUIPO) {
  return (Array.isArray(equipo) ? equipo : [])
    .map((persona) => ({ ...persona, nombre: String(persona?.nombre ?? '').trim() }))
    .filter((persona) => persona.nombre.length > 0)
}

export function hayEquipo(equipo = EQUIPO) {
  return personasDelEquipo(equipo).length > 0
}

export function iniciales(nombre) {
  const palabras = String(nombre ?? '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
  if (palabras.length === 0) return ''
  const primera = palabras[0][0]
  const ultima = palabras.length > 1 ? palabras[palabras.length - 1][0] : ''
  return `${primera}${ultima}`.toLocaleUpperCase('es-AR')
}

export function nombresEnFrase(equipo = EQUIPO) {
  const nombres = personasDelEquipo(equipo).map((persona) => persona.nombre.split(/\s+/)[0])
  if (nombres.length <= 1) return nombres.join('')
  return `${nombres.slice(0, -1).join(', ')} y ${nombres[nombres.length - 1]}`
}
