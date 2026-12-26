export const LARGO_MINIMO = 8
export const RANGO_FILTRADAS = 'https://api.pwnedpasswords.com/range/'

export function normalizarClave(clave) {
  return String(clave ?? '').replace(/[\u2010-\u2015\u2212]/g, '-').trim()
}

export function clavesParaEntrar(clave) {
  const cruda = String(clave ?? '')
  return [...new Set([normalizarClave(cruda), cruda])].filter(Boolean)
}

export async function entrarConClave(auth, correo, clave) {
  let respuesta = { data: null, error: { code: 'invalid_credentials' } }
  for (const password of clavesParaEntrar(clave)) {
    respuesta = await auth.signInWithPassword({ email: correo, password })
    const noCoincide =
      respuesta.error?.code === 'invalid_credentials' || respuesta.error?.message === 'Invalid login credentials'
    if (!noCoincide) return respuesta
  }
  return respuesta
}

export function mensajeLargo(clave) {
  return String(clave ?? '').length < LARGO_MINIMO
    ? `La contraseña tiene que tener al menos ${LARGO_MINIMO} caracteres.`
    : null
}

export async function huellaSha1(texto) {
  const datos = new TextEncoder().encode(String(texto ?? ''))
  const resumen = await globalThis.crypto.subtle.digest('SHA-1', datos)
  return [...new Uint8Array(resumen)].map((byte) => byte.toString(16).padStart(2, '0')).join('').toUpperCase()
}

export function vecesEnRango(respuesta, sufijo) {
  const buscado = String(sufijo ?? '').toUpperCase()
  for (const linea of String(respuesta ?? '').split(/\r?\n/)) {
    const [parte, veces] = linea.trim().split(':')
    if (parte?.toUpperCase() === buscado) return Number.parseInt(veces, 10) || 0
  }
  return 0
}

export async function vecesFiltrada(clave, pedir = globalThis.fetch) {
  try {
    const huella = await huellaSha1(clave)
    const respuesta = await pedir(`${RANGO_FILTRADAS}${huella.slice(0, 5)}`, {
      headers: { 'Add-Padding': 'true' },
      signal: AbortSignal.timeout(5000),
    })
    if (!respuesta.ok) return null
    return vecesEnRango(await respuesta.text(), huella.slice(5))
  } catch {
    return null
  }
}

export async function problemaDeClave(clave, pedir = globalThis.fetch) {
  const largo = mensajeLargo(clave)
  if (largo) return largo
  const veces = await vecesFiltrada(clave, pedir)
  if (veces && veces > 0) {
    return 'Esa contraseña apareció en filtraciones de otros sitios y es fácil de adivinar. Elegí otra.'
  }
  return null
}
