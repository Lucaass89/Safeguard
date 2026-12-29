import { esFalloDeCarga } from './cargaDiferida.js'
import { existeRuta, normalizarRuta } from './metaPaginas.js'

export const MAXIMO_POR_VISITA = 5
const SITIOS = new Set(['safeguard-ar.vercel.app', 'safeguardd.vercel.app'])
const CON_SECCION = new Set(['panel', 'phishguard', 'safelink', 'perfil', 'revisar', 'adquirir'])

const SIN_IMPORTANCIA = [
  /^script error\.?$/i,
  /resizeobserver loop/i,
  /failed to fetch|load failed|networkerror|network request failed/i,
  /abort/i,
  /-extension:\/\//i,
]

export function limpiarMensaje(texto) {
  return String(texto ?? '')
    .replace(/\s+/g, ' ')
    .replace(/"[^"]*"|“[^”]*”|«[^»]*»|`[^`]*`/g, '[texto]')
    .replace(/(^|[\s(:,])'.*'(?=$|[\s),.:;])/g, '$1[texto]')
    .replace(/["“«`].*$/, '[texto]')
    .replace(/[a-z][a-z0-9+.-]*:\/\/\S+/gi, '[dirección]')
    .replace(/\S+@\S+/g, '[correo]')
    .replace(/\b(?:[a-z0-9-]+\.)+[a-z]{2,}\/\S*/gi, '[dirección]')
    .replace(/(?=[\w-]*\d)[\w-]{20,}/g, '[código]')
    .replace(/\d{4,}/g, '[número]')
    .trim()
    .slice(0, 300)
}

export function rutaGeneral(ruta) {
  const limpia = normalizarRuta(ruta)
  if (limpia === '/') return '/'
  if (!existeRuta(limpia)) return '/otra'
  const [primera, segunda] = limpia.slice(1).split('/')
  return segunda && CON_SECCION.has(primera) && /^[a-z]{2,20}$/.test(segunda) ? `/${primera}/${segunda}` : `/${primera}`
}

export function navegadorGeneral(agente) {
  const texto = String(agente ?? '')
  const sistema = [
    [/android/i, 'Android'],
    [/iphone|ipad|ipod/i, 'iOS'],
    [/windows/i, 'Windows'],
    [/mac os/i, 'Mac'],
    [/linux/i, 'Linux'],
  ].find(([patron]) => patron.test(texto))?.[1]
  const app = /SafeGuardApp\/(\d{1,3})/.exec(texto)
  const navegador = app
    ? `App ${app[1]}`
    : [
        [/edg\//i, 'Edge'],
        [/firefox|fxios/i, 'Firefox'],
        [/chrome|crios/i, 'Chrome'],
        [/safari/i, 'Safari'],
      ].find(([patron]) => patron.test(texto))?.[1]
  return `${navegador ?? 'Otro'} en ${sistema ?? 'otro sistema'}`
}

export function textoDelError(error) {
  if (error && typeof error === 'object') return `${error.name || 'Error'}: ${error.message ?? ''}`
  return String(error ?? '')
}

export function servicioDe(direccion, base) {
  try {
    const url = new URL(direccion)
    if (!base || url.origin !== new URL(base).origin) return ''
    const [servicio, , primera, segunda] = url.pathname.slice(1).split('/')
    if (servicio === 'functions') return `función ${primera}`
    if (servicio === 'rest') return primera === 'rpc' ? `consulta ${segunda}` : `tabla ${primera}`
    return servicio === 'auth' ? 'ingreso' : ''
  } catch {
    return ''
  }
}

export function crearAvisador({ base, clave, sitio, ruta, agente, enviar }) {
  const vistos = new Set()
  return function avisar(tipo, crudo) {
    if (!SITIOS.has(sitio) || !base || !clave) return false
    if (SIN_IMPORTANCIA.some((patron) => patron.test(crudo)) || esFalloDeCarga(crudo)) return false
    const mensaje = limpiarMensaje(crudo)
    const huella = `${tipo}|${mensaje}`
    if (!mensaje || vistos.has(huella) || vistos.size >= MAXIMO_POR_VISITA) return false
    vistos.add(huella)
    Promise.resolve(
      enviar(`${base}/rest/v1/rpc/error_registrar`, {
        method: 'POST',
        keepalive: true,
        headers: { 'Content-Type': 'application/json', apikey: clave },
        body: JSON.stringify({
          p_tipo: tipo,
          p_mensaje: mensaje,
          p_ruta: rutaGeneral(ruta()),
          p_navegador: navegadorGeneral(agente),
        }),
      }),
    ).catch(() => {})
    return true
  }
}

export function fetchConAviso(pedir, avisar, base) {
  return async (pedido, opciones) => {
    const respuesta = await pedir(pedido, opciones)
    if (respuesta.status >= 500) {
      const servicio = servicioDe(String(pedido?.url ?? pedido), base)
      if (servicio) avisar('servidor', `${servicio} respondió ${respuesta.status}`)
    }
    return respuesta
  }
}
