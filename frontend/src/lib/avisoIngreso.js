export const CLAVE_DISPOSITIVO = 'sg-dispositivo'
export const FUNCION_INGRESO = 'phishguard-avisar-ingreso'

export function dispositivoValido(id) {
  return typeof id === 'string' && /^[A-Za-z0-9-]{16,64}$/.test(id)
}

function idNuevo() {
  return globalThis.crypto?.randomUUID?.() ?? null
}

export function idDispositivo(lugar = globalThis.localStorage, crear = idNuevo) {
  try {
    const guardado = lugar?.getItem(CLAVE_DISPOSITIVO)
    if (dispositivoValido(guardado)) return guardado
    const nuevo = crear()
    if (!dispositivoValido(nuevo)) return null
    lugar?.setItem(CLAVE_DISPOSITIVO, nuevo)
    return nuevo
  } catch {
    return null
  }
}

function yaAvisado(usuarioId, sesion) {
  const clave = `sg-ingreso:${usuarioId}`
  try {
    if (sesion?.getItem(clave) === '1') return true
    sesion?.setItem(clave, '1')
  } catch {
    return false
  }
  return false
}

export async function avisarIngreso(
  cliente,
  usuarioId,
  { local = globalThis.localStorage, sesion = globalThis.sessionStorage } = {},
) {
  if (!cliente || !usuarioId) return null
  if (yaAvisado(usuarioId, sesion)) return null
  const dispositivo = idDispositivo(local)
  if (!dispositivo) return null
  try {
    const { data, error } = await cliente.functions.invoke(FUNCION_INGRESO, { body: { dispositivo } })
    if (error) return null
    return typeof data?.aviso === 'string' ? data.aviso : null
  } catch {
    return null
  }
}
