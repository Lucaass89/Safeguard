const TANDA = { veces: 20, cada: 10 * 60 * 1000 }
const DIA = { veces: 150, cada: 24 * 60 * 60 * 1000 }
const CORTES = new Set(['sesion', 'limite', 'completo'])
const porCuenta = new Map()
const enTotal = new Map()

function contar(registro, clave, { veces, cada }, ahora) {
  const recientes = (registro.get(clave) ?? []).filter((momento) => ahora - momento < cada)
  if (recientes.length >= veces) return false
  registro.set(clave, [...recientes, ahora])
  if (registro.size > 2000) registro.delete(registro.keys().next().value)
  return true
}

export function pasaEnMemoria(cuenta, ahora = Date.now()) {
  if (!contar(porCuenta, cuenta, TANDA, ahora)) return 'limite'
  return contar(enTotal, 'todas', DIA, ahora) ? null : 'completo'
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
    if (contado.ok) {
      const dicho = await contado.json()
      return dicho === 'ok' ? null : CORTES.has(dicho) ? dicho : 'permiso'
    }
    if (contado.status === 401 || contado.status === 403) return 'sesion'
    if (contado.status !== 404) return 'permiso'
    const cuenta = await pedir(`${base}/auth/v1/user`, opciones)
    if (!cuenta.ok) return 'sesion'
    const { id } = await cuenta.json()
    if (!id) return 'sesion'
    return pasaEnMemoria(id)
  } catch {
    return 'permiso'
  }
}
