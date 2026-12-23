import { rutaParaVolver } from './volverTrasIngreso.js'

export const RUTA_REVISAR = '/revisar'

const CLAVE = 'sg-revision'
const DONDE_SE_REVISA = new Set([RUTA_REVISAR, '/revisar/qr', '/safelink', '/safelink/qr'])

let porRevisar = null
let recordada = null
let deLaCaja = false

function almacenDeSesion() {
  try {
    return globalThis.sessionStorage ?? null
  } catch {
    return null
  }
}

function pedidoCon({ texto = '', archivo = null } = {}) {
  const limpio = String(texto ?? '').trim()
  return limpio || archivo ? { texto: limpio, archivo } : null
}

export function vuelveARevisar(ruta) {
  return String(ruta ?? '').split(/[?#]/)[0] === RUTA_REVISAR
}

export function ingresoDesde(lugar, { crear = false } = {}) {
  const ruta = rutaParaVolver(DONDE_SE_REVISA.has(lugar?.pathname) ? { pathname: RUTA_REVISAR } : lugar)
  return crear ? `${ruta}&crear=1` : ruta
}

export function dejarParaRevisar(pedido) {
  porRevisar = pedidoCon(pedido)
}

export function tomarParaRevisar({ alVolver = false } = {}) {
  const pedido = porRevisar ?? (alVolver && deLaCaja ? recordada : null)
  porRevisar = null
  return pedido
}

export function recordarRevision(pedido = {}, { desdeQr = false } = {}) {
  recordada = pedidoCon(pedido)
  deLaCaja = !desdeQr
}

export function guardarRevision(almacen = almacenDeSesion()) {
  if (!recordada?.texto) return
  try {
    almacen?.setItem(CLAVE, recordada.texto)
  } catch {
    return
  }
}

function sacarGuardada(almacen) {
  try {
    const texto = almacen?.getItem(CLAVE) ?? ''
    almacen?.removeItem(CLAVE)
    return texto
  } catch {
    return ''
  }
}

export function retomarRevision(almacen = almacenDeSesion()) {
  const texto = sacarGuardada(almacen)
  const pedido = recordada ?? pedidoCon({ texto })
  recordada = null
  if (pedido) porRevisar = pedido
}
