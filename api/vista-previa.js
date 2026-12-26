import { sacarFoto } from './_lib/capturar.js'
import { conNavegador } from './_lib/navegador.js'
import { fichaDe, revisarPermiso } from './_lib/permiso.js'
import { direccionPublica, puertoPermitido } from './_lib/salida.js'

const LARGO_MAXIMO = 2048
const A_LA_VEZ = 2
const ESTADOS = { sesion: 401, limite: 429, completo: 429, direccion: 400, bloqueado: 400, ocupado: 503, sin_configurar: 503, permiso: 503 }

let abiertos = 0

function contestar(cuerpo, estado = 200) {
  return new Response(JSON.stringify(cuerpo), {
    status: estado,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' },
  })
}

const fallar = (motivo) => contestar({ fallo: motivo }, ESTADOS[motivo] ?? 502)

export function direccionPedida(crudo) {
  if (typeof crudo !== 'string' || !crudo.trim() || crudo.length > LARGO_MAXIMO) return null
  try {
    const url = new URL(crudo.trim())
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null
    if (url.port && !puertoPermitido(Number(url.port))) return null
    url.username = ''
    url.password = ''
    url.hash = ''
    return url
  } catch {
    return null
  }
}

export async function POST(pedido) {
  const url = direccionPedida((await pedido.json().catch(() => null))?.url)
  if (!url) return fallar('direccion')
  const permiso = await revisarPermiso(fichaDe(pedido), {
    base: process.env.VITE_SUPABASE_URL,
    clave: process.env.VITE_SUPABASE_PUBLISHABLE_KEY,
  })
  if (permiso) return fallar(permiso)

  try {
    await direccionPublica(url.hostname)
  } catch (error) {
    return fallar(error?.motivo ?? 'dns')
  }

  if (abiertos >= A_LA_VEZ) return fallar('ocupado')
  abiertos += 1
  try {
    return contestar(await conNavegador((navegador, salida) => sacarFoto(navegador, url.href, { bloqueados: salida.bloqueados })))
  } catch (error) {
    if (!error?.motivo) console.error('vista-previa', error?.name ?? 'Error')
    return fallar(error?.motivo ?? 'conexion')
  } finally {
    abiertos -= 1
  }
}
