import { olvidarMembresia } from './membresia.js'

const ESPERA_MS = 3000
let destinoAlSalir = null

export function tomarDestinoAlSalir() {
  const destino = destinoAlSalir
  destinoAlSalir = null
  return destino
}

function almacenDeSesion() {
  try {
    return globalThis.sessionStorage ?? null
  } catch {
    return null
  }
}

function olvidarCuenta(usuarioId, almacen) {
  olvidarMembresia()
  try {
    almacen?.removeItem('sg-recibido')
    almacen?.removeItem('sg-empresa-borrador')
    if (usuarioId) almacen?.removeItem(`sg-acceso:${usuarioId}`)
  } catch {
    void 0
  }
}

async function sinDemorar(pedido, espera) {
  let reloj = null
  const tope = new Promise((resolver) => {
    reloj = setTimeout(resolver, espera)
  })
  try {
    await Promise.race([Promise.resolve(pedido).catch(() => {}), tope])
  } finally {
    clearTimeout(reloj)
  }
}

export async function dejarDeAvisar(cliente, { token = null, enTodos = false, espera = ESPERA_MS } = {}) {
  if (enTodos) {
    await sinDemorar(cliente.rpc('push_borrar_otros', { p_token: '' }).then(() => {}), espera)
    return
  }
  if (token) await sinDemorar(cliente.rpc('push_borrar', { p_token: token }).then(() => {}), espera)
}

async function salir(cliente, scope) {
  try {
    const { error } = await cliente.auth.signOut({ scope })
    return error ?? null
  } catch (error) {
    return error
  }
}

export async function cerrarSesion(
  cliente,
  {
    usuarioId = null,
    token = null,
    enTodos = false,
    destino = null,
    almacen = almacenDeSesion(),
    espera = ESPERA_MS,
  } = {},
) {
  if (enTodos) {
    const error = await salir(cliente, 'others')
    if (error) return { error }
  }
  await dejarDeAvisar(cliente, { token, enTodos, espera })
  olvidarCuenta(usuarioId, almacen)
  destinoAlSalir = destino
  const error = await salir(cliente, 'local')
  return { error }
}
