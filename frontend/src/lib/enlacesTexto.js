import { analizar } from './analisis.js'
import { leerEnlace } from './enlace.js'
import { marcaOficialDe, plataformaDe } from './marcas.js'

const CON_ESQUEMA = /(?:https?:\/\/|(?<![\p{L}\p{N}@.-])w{2,}\.)[^\s<>"“”«»]+/giu
const SIN_ESQUEMA = /(?<![\p{L}\p{N}@._/-])(?:[\p{L}\p{N}](?:[\p{L}\p{N}-]{0,61}[\p{L}\p{N}])?\.)+[a-z]{2,24}(?::\d{2,5})?(?:[/?#][^\s<>"“”«»]*)?(?![\p{L}\p{N}@-])/giu
const CORREO = /(?<![\p{L}\p{N}._%+-])[\p{L}\p{N}._%+-]+@[\p{L}\p{N}-]+(?:\.[\p{L}\p{N}-]+)+/gu
const COLA = /(?<![)\]},.;:!?…'’*_])[)\]},.;:!?…'’*_]+$/u

const PALABRAS_COMUNES = new Set([
  'me', 'es', 'de', 'la', 'no', 'se', 'si', 'su', 'al', 'ir', 'pa', 've', 'va', 'do', 'as', 'so', 'id', 'in', 'is', 'it', 'us', 'to',
  'by', 'my', 'am', 'pm', 'ms', 're', 'mu', 'at', 'be', 'pro', 'help', 'online', 'gratis', 'hoy', 'ahora', 'bueno', 'dia',
])
const ARCHIVOS = new Set(['zip', 'mov', 'sh', 'md', 'py', 'rs', 'pl', 'ps', 'ai', 'java'])

export function destapar(texto) {
  return String(texto ?? '')
    .replace(/hxxps/gi, 'https')
    .replace(/hxxp/gi, 'http')
    .replace(/\[\.\]|\(\.\)|\{\.\}/g, '.')
    .replace(/(?<=[\p{L}\p{N}])\s?[[({]\s?(?:punto|dot)\s?[\])}]\s?(?=[\p{L}\p{N}])/giu, '.')
    .replace(/(?<=[\p{L}\p{N}])\s+punto\s+(?=(?:com|net|org|ar|top|xyz|click|info|app|site|online)\b)/giu, '.')
    .replace(/\bh\s*t\s*t\s*p\s*s\s*:\s*\/\s*\//gi, 'https://')
    .replace(/\bh\s*t\s*t\s*p\s*:\s*\/\s*\//gi, 'http://')
}

function recortar(texto) {
  let limpio = texto.replace(COLA, '')
  if (/\)$/.test(texto.replace(/(?<![.,;:!?…])[.,;:!?…]+$/u, '')) && limpio.includes('(') && !limpio.includes(')')) limpio += ')'
  return limpio
}

function esPalabraPegada(texto) {
  const [autoridad] = texto.split(/[/?#:]/)
  if (autoridad.length !== texto.length) return false
  const partes = autoridad.split('.')
  const final = partes.at(-1)
  if (/^\p{Lu}\p{Ll}/u.test(final)) return true
  const conocido = autoridad.toLowerCase()
  if (marcaOficialDe(conocido) || plataformaDe(conocido)) return false
  const bajo = final.toLowerCase()
  if (ARCHIVOS.has(bajo)) return true
  return partes.length === 2 && PALABRAS_COMUNES.has(bajo) && /^\p{L}+$/u.test(partes[0])
}

function esAlias(texto, antes) {
  if (/[/?#:]/.test(texto)) return false
  return /\.mp$/i.test(texto) || /\balias\b[^\p{L}\p{N}]*(?:es |era |de \p{L}+ )?[^\p{L}\p{N}]*$/iu.test(antes)
}

function sirve(texto, conEsquema, antes) {
  if (conEsquema) return true
  const leido = leerEnlace(texto)
  if (leido?.estado !== 'web' || (leido.alojamiento && !/[/?#]/.test(texto))) return false
  return !esPalabraPegada(texto) && !esAlias(texto, antes)
}

export function tramosDeCorreo(texto) {
  return [...String(texto ?? '').matchAll(CORREO)].map((hallado) => {
    const limpio = hallado[0].replace(/(?<![.-])[.-]+$/, '')
    return { desde: hallado.index, hasta: hallado.index + limpio.length, texto: limpio }
  })
}

function pisaAlguno(tramos) {
  let i = 0
  return (desde, hasta) => {
    while (i < tramos.length && tramos[i].hasta <= desde) i += 1
    return i < tramos.length && tramos[i].desde < hasta
  }
}

export function tramosDeEnlace(texto, { completos = false } = {}) {
  const fuente = String(texto ?? '')
  const correos = tramosDeCorreo(fuente)
  const tramos = []
  const patrones = completos ? [[CON_ESQUEMA, true]] : [[CON_ESQUEMA, true], [SIN_ESQUEMA, false]]
  for (const [patron, conEsquema] of patrones) {
    const ocupados = [correos, [...tramos]].map(pisaAlguno)
    for (const hallado of fuente.matchAll(patron)) {
      const limpio = recortar(hallado[0])
      const desde = hallado.index
      if (!limpio || ocupados.some((pisa) => pisa(desde, desde + limpio.length)) || !sirve(limpio, conEsquema, fuente.slice(Math.max(0, desde - 24), desde))) continue
      tramos.push({ desde, hasta: desde + limpio.length, texto: limpio })
    }
  }
  return tramos.sort((a, b) => a.desde - b.desde)
}

export function enlacesDelTexto(texto, opciones = {}) {
  const crudo = String(texto ?? '')
  const hallados = [...tramosDeEnlace(crudo, opciones), ...tramosDeEnlace(destapar(crudo), opciones)].map((tramo) => tramo.texto)
  return [...new Set(hallados)]
}

export function enlacesEn(texto) {
  return enlacesDelTexto((texto ?? '').trim()).filter((enlace) => analizar(enlace))
}
