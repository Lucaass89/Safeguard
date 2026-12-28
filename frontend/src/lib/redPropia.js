const NUMERO = '\\.\\d{1,3}'
const IPV4 = new RegExp(`^(?:0\\.0\\.0\\.0|(?:10|127)(?:${NUMERO}){3}|(?:169\\.254|192\\.168|172\\.(?:1[6-9]|2\\d|3[01]))(?:${NUMERO}){2})$`)
const IPV6 = /^\[(?:::1?|(?:f[cd][0-9a-f]{2}|fe[89ab][0-9a-f]):[0-9a-f:]*)\]$/i
const NOMBRE = /^(?:localhost|(?:[a-z0-9_-]+\.)+(?:localhost|local|lan|internal|intranet|home\.arpa))$/i

export const CONSEJO_EN_TU_RED =
  'El enlace va a algo de tu casa o de tu trabajo, como el router, así que no lo podemos ver desde acá. Entrá solo si lo buscabas vos o si te lo pasó alguien que conocés.'

export function esDeTuRed(host) {
  const nombre = String(host ?? '')
  return IPV4.test(nombre) || IPV6.test(nombre) || NOMBRE.test(nombre)
}

function direccionDe(lectura) {
  if (lectura.url) return lectura.url
  try {
    return new URL(lectura.entrada)
  } catch {
    return null
  }
}

const UN_SOLO_NOMBRE = /^[a-z0-9_-]+$/i

export function vaATuRed(lectura, { abierta = false } = {}) {
  if (!lectura?.host || lectura.formaIp || lectura.entrada.includes('\\')) return false
  if (!esDeTuRed(lectura.host) && !(abierta && UN_SOLO_NOMBRE.test(lectura.host))) return false
  const url = direccionDe(lectura)
  if (url?.protocol !== 'http:' && url?.protocol !== 'https:') return false
  return !url.search && !url.username && !url.password
}

export function motivoDeTuRed(host) {
  const que = IPV4.test(host) || IPV6.test(host) ? 'una dirección IP de tu propia red (como la del router o la de una impresora)' : 'un nombre de tu propia red (como el del router o el de una impresora)'
  return `Lleva a ${host}, ${que}, no a un sitio de internet.`
}
