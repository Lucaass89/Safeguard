import {
  amenazaCreible,
  analizar,
  combinarConAmenaza,
  combinarConEnriquecimiento,
  marcarSinAbrir,
  marcarSinVerificar,
  motivosLimpios,
  queHacer,
} from './analisis.js'
import { enlacesEn } from './enlacesTexto.js'
import { hostsDelRecorrido, nombresParaBuscar, sinFragmento } from './enlace.js'
import { leerTodo } from './leerTodo.js'
import { SIN_ABRIR, SIN_BASE } from './veredicto.js'

export { analizar, leerTodo }

export const HORAS_LISTA = 6
export const MAX_MOTIVOS = 4
export const MAX_RECORDADAS = 200
export const SITIO = 'https://safeguard-ar.vercel.app'
export const MAX_LARGO_AVISO = 140

const PESO = { rojo: 2, amarillo: 1 }

export function esPagina(url) {
  try {
    const destino = new URL(url)
    return destino.protocol === 'http:' || destino.protocol === 'https:'
  } catch {
    return false
  }
}

export function debeAbrir(local) {
  if (!local || local.sinSitio || local.demasiadoLarga) return false
  return local.nivel !== 'verde'
}

export function urlParaAbrir(local) {
  return debeAbrir(local) ? sinFragmento(local.url) : null
}

export function listaVigente(guardada, ahora = Date.now(), horas = HORAS_LISTA) {
  if (!guardada || !Array.isArray(guardada.filas) || typeof guardada.guardadaEn !== 'number') return false
  const edad = ahora - guardada.guardadaEn
  return edad >= 0 && edad < horas * 60 * 60 * 1000
}

export function paginaDeLista(servidor, desde, hasta) {
  const consulta = new URL('/rest/v1/amenazas', servidor)
  consulta.searchParams.set('select', 'dominio,nivel,motivo,veces_reportado,origen')
  consulta.searchParams.set('order', 'dominio')
  consulta.searchParams.set('offset', String(desde))
  consulta.searchParams.set('limit', String(hasta - desde + 1))
  return consulta
}

export function indiceDeAmenazas(filas) {
  const indice = new Map()
  for (const fila of filas ?? []) {
    const dominio = String(fila?.dominio ?? '').trim().toLowerCase()
    if (!dominio.includes('.') || !PESO[fila.nivel] || !amenazaCreible(fila, dominio)) continue
    const previa = indice.get(dominio)
    if (!previa || PESO[fila.nivel] > PESO[previa.nivel]) {
      indice.set(dominio, {
        nivel: fila.nivel,
        motivo: fila.motivo ?? null,
        veces_reportado: fila.veces_reportado ?? 1,
        origen: fila.origen ?? null,
      })
    }
  }
  return indice
}

export function peorAmenaza(indice, sitios) {
  let peor = null
  for (const nombre of nombresParaBuscar(sitios)) {
    const amenaza = indice?.get(nombre)
    if (amenaza && (!peor || PESO[amenaza.nivel] > PESO[peor.nivel])) peor = amenaza
  }
  return peor
}

export function sitiosARevisar(local, extra) {
  return [local?.host || local?.dominio, ...hostsDelRecorrido(extra)]
}

export function estadoDe(local, { indice = null, extra = null, intentoAbrir = false, aviso = '' } = {}) {
  const amenaza = indice ? peorAmenaza(indice, sitiosARevisar(local, extra)) : null
  let final = combinarConEnriquecimiento(combinarConAmenaza(local, amenaza), extra)
  if (intentoAbrir && !extra) final = marcarSinAbrir(final, SIN_ABRIR)
  if (!indice) final = marcarSinVerificar(final, SIN_BASE)
  return {
    nivel: final.nivel,
    dominio: final.dominioDestino ?? final.dominio,
    url: final.url,
    motivos: motivosLimpios(final.motivos).slice(0, MAX_MOTIVOS),
    hacer: queHacer(final.nivel, final),
    deTuRed: Boolean(final.deTuRed),
    aviso,
  }
}

const BUSCADOR = /(^|\.)(google\.[a-z]{2,3}(\.[a-z]{2})?|bing\.com|duckduckgo\.com)$/i
export const MAX_RESULTADOS = 60

function desdeBase64(texto) {
  try {
    const base = texto.replace(/-/g, '+').replace(/_/g, '/')
    const binario = atob(base + '='.repeat((4 - (base.length % 4)) % 4))
    return new TextDecoder().decode(Uint8Array.from(binario, (letra) => letra.charCodeAt(0)))
  } catch {
    return null
  }
}

function externo(texto) {
  if (!texto) return null
  try {
    const destino = new URL(texto)
    if (destino.protocol !== 'http:' && destino.protocol !== 'https:') return null
    if (BUSCADOR.test(destino.hostname)) return null
    destino.hash = ''
    return destino.href
  } catch {
    return null
  }
}

export function destinoDeResultado(href, pagina) {
  let enlace
  try {
    enlace = new URL(href, pagina)
  } catch {
    return null
  }
  const host = enlace.hostname.toLowerCase()
  if (BUSCADOR.test(host) && host.includes('google.') && enlace.pathname === '/url') {
    return externo(enlace.searchParams.get('q') ?? enlace.searchParams.get('url'))
  }
  if (BUSCADOR.test(host) && host.endsWith('bing.com') && enlace.pathname.startsWith('/ck/')) {
    const cifrado = enlace.searchParams.get('u') ?? ''
    return cifrado.startsWith('a1') ? externo(desdeBase64(cifrado.slice(2))) : null
  }
  if (BUSCADOR.test(host) && host.endsWith('duckduckgo.com') && enlace.pathname === '/l/') {
    return externo(enlace.searchParams.get('uddg'))
  }
  return externo(enlace.href)
}

export const NOMBRES_CIRCULO = {
  verde: 'Verde: no vemos señales en la dirección',
  amarillo: 'Amarillo: hay algo raro',
  rojo: 'Rojo: no lo abras',
  gris: 'Gris: no lo podemos revisar',
}

export function textoCirculo(estado) {
  const base = `SafeLink · ${NOMBRES_CIRCULO[estado.nivel] ?? NOMBRES_CIRCULO.gris}`
  if (estado.nivel === 'verde') {
    return `${base}. No garantiza que sea seguro: antes de poner una clave, fijate que la dirección sea la oficial.`
  }
  const motivo = estado.motivos?.[0]
  return motivo ? `${base}. ${motivo}` : `${base}.`
}

export function marcaDeResultado(url, indice) {
  const local = analizar(url)
  if (!local) return null
  const estado = estadoDe(local, { indice })
  return { nivel: estado.nivel, texto: textoCirculo(estado) }
}

export function marcasDeResultados(enlaces, pagina, indice, maximo = MAX_RESULTADOS) {
  const marcas = {}
  for (const enlace of (Array.isArray(enlaces) ? enlaces : []).slice(0, maximo)) {
    if (typeof enlace !== 'string' || enlace.length > 4096) continue
    const destino = destinoDeResultado(enlace, pagina)
    if (!destino || destino.length > 2048) continue
    const marca = marcaDeResultado(destino, indice)
    if (marca) marcas[enlace] = marca
  }
  return marcas
}

export function recordar(mapa, clave, valor, maximo = MAX_RECORDADAS) {
  if (mapa.has(clave)) mapa.delete(clave)
  mapa.set(clave, valor)
  while (mapa.size > maximo) mapa.delete(mapa.keys().next().value)
  return valor
}

export function debeAvisar(estado, { activo = true, avisados = new Set() } = {}) {
  if (!activo || estado?.nivel !== 'rojo' || !estado.dominio) return false
  return !avisados.has(estado.dominio)
}

export function textoAviso(estado) {
  const motivo = estado?.motivos?.[0] ?? 'Encontramos señales fuertes de engaño.'
  const corto = motivo.length > MAX_LARGO_AVISO ? `${motivo.slice(0, MAX_LARGO_AVISO - 1).trimEnd()}…` : motivo
  return {
    titulo: `Rojo: ${estado?.dominio ?? 'esta página'}`,
    mensaje: `${corto} No escribas claves ni datos de una tarjeta.`,
  }
}

export const TITULOS_REVISION = {
  verde: 'Verde: no vimos señales de riesgo',
  amarillo: 'Amarillo: hay algo raro',
  rojo: 'Rojo: no lo abras',
  gris: 'Gris: no lo pudimos revisar',
}

export function textoRevision(estado) {
  const nivel = TITULOS_REVISION[estado?.nivel] ? estado.nivel : 'gris'
  const base = estado?.motivos?.[0] ?? estado?.hacer ?? ''
  const extra = nivel === 'rojo' ? ' No escribas claves ni datos de una tarjeta.' : ''
  const cuerpo = `${base}${extra}`.trim()
  const corto = cuerpo.length > MAX_LARGO_AVISO ? `${cuerpo.slice(0, MAX_LARGO_AVISO - 1).trimEnd()}…` : cuerpo
  const dominio = estado?.dominio ? ` · ${estado.dominio}` : ''
  return {
    titulo: `${TITULOS_REVISION[nivel]}${dominio}`,
    mensaje: corto || 'SafeLink revisó esta dirección.',
  }
}

export const VENTANA = {
  rojo: { sello: 'Rojo', frase: 'No lo abras' },
  amarillo: { sello: 'Amarillo', frase: 'Mirá bien antes de seguir' },
  verde: { sello: 'Verde', frase: 'No vimos señales de riesgo' },
  gris: { sello: 'Gris', frase: 'No lo abras hasta confirmarlo' },
}

export const MIRANDO = 'SafeLink está mirando esta pestaña.'

function sinLaPrimeraFrase(texto) {
  const corte = texto.indexOf('. ')
  return corte < 0 ? texto : texto.slice(corte + 2)
}

export function ventanaDe(estado) {
  const datos = VENTANA[estado?.nivel]
  if (!datos) return { nivel: 'neutro', sello: '', frase: estado?.hacer || MIRANDO, hacer: '' }
  const frase = estado.deTuRed && estado.nivel === 'gris' ? 'Es una dirección de tu propia red' : datos.frase
  return { nivel: estado.nivel, ...datos, frase, hacer: sinLaPrimeraFrase(estado.hacer ?? '') }
}

export function enlaceDeContexto({ linkUrl = '', selectionText = '' } = {}) {
  const enlace = String(linkUrl ?? '').trim()
  if (enlace && esPagina(enlace)) return enlace
  const [primero] = enlacesEn(String(selectionText ?? ''))
  return primero ?? null
}

export const NIVELES_MARCA = ['rojo', 'amarillo']

export function marcaDeEnlace(url, indice = null) {
  if (!esPagina(url)) return null
  const local = analizar(url)
  if (!local) return null
  const estado = estadoDe(local, { indice })
  if (!NIVELES_MARCA.includes(estado.nivel)) return null
  return { nivel: estado.nivel, dominio: estado.dominio, motivo: estado.motivos[0] ?? '' }
}

export function enlaceAlPanel(url, sitio = SITIO) {
  const destino = new URL('/panel/enlaces', sitio)
  if (esPagina(url)) destino.searchParams.set('url', sinFragmento(url))
  return destino.toString()
}

export const ICONOS = {
  verde: { color: '#16a34a', simbolo: 'tilde', titulo: 'Verde' },
  amarillo: { color: '#d97706', simbolo: 'atencion', titulo: 'Amarillo' },
  rojo: { color: '#dc2626', simbolo: 'cruz', titulo: 'Rojo' },
  gris: { color: '#64748b', simbolo: 'pregunta', titulo: 'Gris' },
  neutro: { color: '#1a52be', simbolo: 'logo', titulo: '' },
}

export function iconoDe(nivel) {
  return ICONOS[nivel] ?? ICONOS.neutro
}

export function tituloIcono(estado) {
  const { titulo } = iconoDe(estado?.nivel)
  if (!titulo || !estado?.dominio) return 'SafeLink'
  return `SafeLink · ${titulo} · ${estado.dominio}`
}

export function trazosSimbolo(simbolo, lado) {
  const c = lado / 2
  const r = lado * 0.17
  if (simbolo === 'tilde') return [[[c - r, c], [c - r * 0.25, c + r * 0.75], [c + r, c - r * 0.7]]]
  if (simbolo === 'cruz') return [[[c - r * 0.75, c - r * 0.75], [c + r * 0.75, c + r * 0.75]], [[c + r * 0.75, c - r * 0.75], [c - r * 0.75, c + r * 0.75]]]
  if (simbolo === 'atencion') return [[[c, c - r], [c, c + r * 0.2]], [[c, c + r * 0.85], [c, c + r * 0.9]]]
  if (simbolo === 'pregunta') return [[[c - r * 0.6, c - r * 0.45], [c - r * 0.3, c - r], [c + r * 0.4, c - r], [c + r * 0.7, c - r * 0.45], [c, c + r * 0.1], [c, c + r * 0.3]], [[c, c + r * 0.85], [c, c + r * 0.9]]]
  return []
}

export const LOGO = {
  ancho: 267,
  alto: 269,
  barras: [
    '4,154 5,188 137,262 142,263 142,231',
    '4,89 6,123 201,227 227,193 195,190',
    '4,8 12,8 67,37 46,37 47,40 257,154 233,186 214,177 208,173 214,165 212,163 6,52',
    '30,8 118,8 238,74 240,59 266,73 266,124 109,37 84,37',
  ],
  degradado: [
    [0, '#2ad4ee'],
    [0.34, '#1e8ed4'],
    [0.66, '#1a52be'],
    [1, '#1a1c8c'],
  ],
}

export function barrasLogo(lado, margen = 0.06) {
  const util = lado * (1 - margen * 2)
  const escala = util / Math.max(LOGO.ancho, LOGO.alto)
  const dx = (lado - LOGO.ancho * escala) / 2
  const dy = (lado - LOGO.alto * escala) / 2
  return LOGO.barras.map((barra) =>
    barra.split(' ').map((par) => {
      const [x, y] = par.split(',').map(Number)
      return [dx + x * escala, dy + y * escala]
    }),
  )
}
