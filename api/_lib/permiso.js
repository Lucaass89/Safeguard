const POR_TANDA = 20
const TANDA_MS = 10 * 60 * 1000
const usos = new Map()

export function pasaEnMemoria(clave, ahora = Date.now()) {
  const recientes = (usos.get(clave) ?? []).filter((momento) => ahora - momento < TANDA_MS)
  if (recientes.length >= POR_TANDA) return false
  usos.set(clave, [...recientes, ahora])
  if (usos.size > 2000) usos.delete(usos.keys().next().value)
  return true
}

export function fichaDe(pedido) {
  const hallada = (pedido.headers.get('authorization') ?? '').match(/^Bearer ([\w-]+\.[\w-]+\.[\w-]+)$/)
  return hallada?.[1] ?? null
}

export async function revisarPermiso(ficha, { base, clave, pedir = fetch }) {
  if (!base || !clave) return 'sin_configurar'
  if (!ficha) return 'sesion'
  const cabeceras = { apikey: clave, authorization: `Bearer ${ficha}`, 'content-type': 'application/json' }
  const opciones = { headers: cabeceras, signal: AbortSignal.timeout(5000) }
  try {
    const contado = await pedir(`${base}/rest/v1/rpc/safelink_vista_previa_pasar`, { ...opciones, method: 'POST', body: '{}' })
    if (contado.ok) return (await contado.json()) === true ? null : 'limite'
    if (contado.status === 401 || contado.status === 403) return 'sesion'
    if (contado.status !== 404) return 'permiso'
    const cuenta = await pedir(`${base}/auth/v1/user`, opciones)
    if (!cuenta.ok) return 'sesion'
    const { id } = await cuenta.json()
    if (!id) return 'sesion'
    return pasaEnMemoria(id) ? null : 'limite'
  } catch {
    return 'permiso'
  }
}
