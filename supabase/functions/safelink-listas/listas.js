export const LISTAS = [
  {
    origen: 'openphish',
    nombre: 'OpenPhish',
    url: 'https://raw.githubusercontent.com/openphish/public_feed/refs/heads/main/feed.txt',
    minimo: 20,
  },
]

export const MAXIMO_POR_LISTA = 5000
export const DIAS_SIN_VER = 3

const ETIQUETA = /^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$/
const IPV4 = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/

export function hostDeLista(linea) {
  const texto = String(linea ?? '').trim()
  if (!texto || texto.startsWith('#') || texto.length > 2048) return null
  let host
  try {
    host = new URL(texto.includes('://') ? texto : `http://${texto}`).hostname
  } catch {
    return null
  }
  host = host.toLowerCase().replace(/\.$/, '').replace(/^www\./, '')
  if (host.length < 3 || host.length > 253 || !host.includes('.')) return null
  const ip = host.match(IPV4)
  if (ip) return ip.slice(1).every((parte) => Number(parte) <= 255) ? host : null
  return host.split('.').every((etiqueta) => ETIQUETA.test(etiqueta)) ? host : null
}

function entradas(lista) {
  return (lista ?? []).map((valor) => String(valor).toLowerCase())
}

export function armarPlataformas(datos) {
  return {
    propias: new Set([...entradas(datos?.contenidoDeTerceros), ...entradas(datos?.direccionesTemporales)]),
    acortadores: new Set(entradas(datos?.acortadores)),
  }
}

function terminaEn(host, conjunto) {
  for (const base of conjunto) {
    if (host === base || host.endsWith(`.${base}`)) return base
  }
  return null
}

export function motivoParaDescartar(host, { registrable, populares, plataformas }) {
  if (IPV4.test(host)) return null
  if (terminaEn(host, plataformas.acortadores)) return 'acortador'
  const plataforma = terminaEn(host, plataformas.propias)
  if (plataforma) return host === plataforma ? 'plataforma' : null
  const dominio = registrable(host)
  if (!dominio) return 'sin_dominio'
  if (populares.has(dominio)) return 'popular'
  return null
}

export function hostsDeLista(texto, contexto, maximo = MAXIMO_POR_LISTA) {
  const hosts = new Set()
  const descartados = {}
  for (const linea of String(texto ?? '').split('\n')) {
    const host = hostDeLista(linea)
    if (!host || hosts.has(host)) continue
    const motivo = motivoParaDescartar(host, contexto)
    if (motivo) {
      descartados[motivo] = (descartados[motivo] ?? 0) + 1
      continue
    }
    hosts.add(host)
    if (hosts.size >= maximo) break
  }
  return { hosts: [...hosts], descartados }
}

export function sinWww(host) {
  const limpio = String(host ?? '').toLowerCase()
  return limpio.startsWith('www.') ? limpio.slice(4) : limpio
}
