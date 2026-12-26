const CLAVE = 'sg-volver'
const POR_DEFECTO = '/panel'
const PROPIO = 'https://safeguard.invalid'

function almacenDeSesion() {
  try {
    return globalThis.sessionStorage ?? null
  } catch {
    return null
  }
}

export function destinoSeguro(valor) {
  if (typeof valor !== 'string' || !valor.startsWith('/') || /\p{Cc}/u.test(valor)) return POR_DEFECTO
  try {
    const destino = new URL(valor, PROPIO)
    if (destino.origin !== PROPIO || destino.pathname.replace(/\/+$/, '') === '/ingresar') return POR_DEFECTO
    return valor
  } catch {
    return POR_DEFECTO
  }
}

export function rutaParaVolver({ pathname = '', search = '', hash = '' } = {}) {
  return `/ingresar?volver=${encodeURIComponent(`${pathname}${search}${hash}`)}`
}

export function guardarVolver(valor, almacen = almacenDeSesion()) {
  if (typeof valor !== 'string' || destinoSeguro(valor) !== valor) return
  try {
    almacen?.setItem(CLAVE, valor)
  } catch {
    return
  }
}

export function leerVolver(almacen = almacenDeSesion()) {
  try {
    return almacen?.getItem(CLAVE) ?? null
  } catch {
    return null
  }
}

export function olvidarVolver(almacen = almacenDeSesion()) {
  try {
    almacen?.removeItem(CLAVE)
  } catch {
    return
  }
}

export function elegirDestino(parametro, guardado) {
  return destinoSeguro(parametro ?? guardado ?? null)
}
