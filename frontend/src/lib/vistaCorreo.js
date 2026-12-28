import { dominioBase, esDominioOficial } from './analisis.js'
import { sacarEnvoltorio } from './envoltorios.js'
import { elegirMarcas, marcasDeEvidencias, numeroDe, partirConMarcas } from './marcasVista.js'
import { puntosAlAbrir } from './vistaEnlaces.js'

const PERMITIDAS = new Set([
  'a', 'abbr', 'address', 'article', 'aside', 'b', 'big', 'blockquote', 'br', 'caption', 'center', 'code', 'col', 'colgroup', 'dd', 'del', 'div', 'dl', 'dt',
  'em', 'figcaption', 'figure', 'font', 'footer', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'header', 'hr', 'i', 'ins', 'label', 'li', 'main', 'nav', 'ol', 'p', 'pre',
  's', 'section', 'small', 'span', 'strike', 'strong', 'sub', 'sup', 'table', 'tbody', 'td', 'tfoot', 'th', 'thead', 'tr', 'tt', 'u', 'ul',
])
const SIN_CIERRE = new Set(['br', 'hr', 'col'])
const ATRIBUTOS = new Set([
  'align', 'bgcolor', 'border', 'cellpadding', 'cellspacing', 'class', 'color', 'colspan', 'dir', 'face', 'height', 'rowspan', 'size', 'start', 'style', 'type', 'valign', 'width',
])
const FOTO_SEGURA = /^data:image\/(?:png|jpe?g|gif|webp|bmp);base64,[a-z0-9+/=\s]+$/i
const LARGO_FOTO = 4_000_000

export function escapar(texto) {
  return String(texto ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')
}

export function estiloSeguro(css) {
  return String(css ?? '')
    .replace(/\\/g, '')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/@import[^;}]*(?:;|$)/gi, '')
    .replace(/@font-face\s*\{[^}]*\}/gi, '')
    .replace(/(?:url|image-set|image|src|attr|expression|element)\s*\([^)]*\)?/gi, 'none')
    .replace(/(?:behavior|-moz-binding|-ms-filter|filter)\s*:[^;}]*/gi, '')
    .replace(/position\s*:\s*(?:fixed|sticky)/gi, 'position:static')
    .replace(/<\/?style|<!--|-->|<\/?script/gi, '')
}

function enBase64(bytes) {
  let texto = ''
  for (let i = 0; i < bytes.length; i += 0x8000) texto += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(texto)
}

function fotoDe(src, imagenes) {
  const limpio = String(src ?? '').trim()
  if (FOTO_SEGURA.test(limpio)) return limpio.replace(/\s+/g, '')
  const cid = limpio.match(/^cid:(.+)$/i)?.[1]
  if (!cid) return null
  let buscado = cid
  try {
    buscado = decodeURIComponent(cid)
  } catch {
    buscado = cid
  }
  const parte = (imagenes ?? []).find((imagen) => imagen.cid === buscado || imagen.cid === cid)
  if (!parte || !/^image\/(?:png|jpe?g|gif|webp|bmp)$/.test(parte.tipo)) return null
  const bytes = parte.bytes
  return bytes?.length && bytes.length < LARGO_FOTO ? `data:${parte.tipo};base64,${enBase64(bytes)}` : null
}

const medida = (valor) => {
  const numero = Number.parseInt(valor ?? '', 10)
  return Number.isFinite(numero) && numero > 0 && numero <= 2000 ? numero : null
}

function dibujarFoto(atributos, imagenes) {
  const foto = fotoDe(atributos.src, imagenes)
  const ancho = medida(atributos.width)
  const alto = medida(atributos.height)
  if ((ancho !== null && ancho <= 3) || (alto !== null && alto <= 3)) return ''
  const alt = escapar((atributos.alt ?? '').trim().slice(0, 120))
  if (foto) return `<img src="${foto}" alt="${alt}"${ancho ? ` width="${ancho}"` : ''} style="max-width:100%;height:auto">`
  const estilo = `${ancho ? `width:${Math.min(ancho, 640)}px;` : ''}${alto ? `min-height:${Math.min(alto, 260)}px` : ''}`
  return `<span class="sgv-foto" style="${estilo}">${alt || 'Imagen'}</span>`
}

function dibujarCampo(nombre, atributos, numeroDelCampo) {
  const tipo = (atributos.type ?? '').toLowerCase()
  if (tipo === 'hidden') return ''
  const texto = escapar((atributos.value || atributos.placeholder || atributos.name || '').slice(0, 60))
  if (['submit', 'button', 'image', 'reset'].includes(tipo)) return `<span class="sgv-boton">${texto || 'Enviar'}</span>`
  if (['checkbox', 'radio'].includes(tipo)) return '<span class="sgv-casilla"></span>'
  const sensible = tipo === 'password' || /pass|clave|cvv|cvc|tarjeta|card/i.test(`${atributos.name} ${atributos.placeholder} ${atributos.autocomplete}`)
  const marca = sensible && numeroDelCampo ? ` sgv-marca" data-numero="${numeroDelCampo}` : ''
  return `<span class="sgv-campo${marca}">${tipo === 'password' ? '••••••••' : texto || '&nbsp;'}</span>`
}

function marcar(tramo) {
  const numero = tramo.numero ? ` data-numero="${tramo.numero}"` : ''
  return `<mark class="sgv-marca"${numero}>${escapar(tramo.texto)}</mark>`
}

function conMarcas(texto, desde, marcas) {
  const propias = marcas.filter((marca) => marca.hasta > desde && marca.desde < desde + texto.length)
  if (!propias.length) return escapar(texto)
  const locales = propias.map((marca) => ({
    ...marca,
    desde: Math.max(0, marca.desde - desde),
    hasta: Math.min(texto.length, marca.hasta - desde),
    numero: marca.hasta <= desde + texto.length ? marca.numero : null,
  }))
  return partirConMarcas(texto, locales).map((tramo) => (tramo.marcado ? marcar(tramo) : escapar(tramo.texto))).join('')
}

function etiqueta(nombre, atributos) {
  const permitidos = Object.entries(atributos)
    .filter(([clave]) => ATRIBUTOS.has(clave))
    .map(([clave, valor]) => [clave, clave === 'style' ? estiloSeguro(valor) : valor])
    .filter(([, valor]) => valor !== '')
    .map(([clave, valor]) => ` ${clave}="${escapar(valor)}"`)
  return `<${nombre}${permitidos.join('')}>`
}

export function dibujarHtml(lectura, { marcas = [], enlaces = [], imagenes = [], numeroDelCampo = null } = {}) {
  const salida = []
  const abiertas = []
  let numeroDeEnlace = -1
  for (const pieza of lectura.piezas) {
    if (pieza.tipo === 'texto') {
      if ('desde' in pieza) salida.push(`${/^\s/.test(pieza.texto) && !/^\s/.test(pieza.limpio) ? ' ' : ''}${conMarcas(pieza.limpio, pieza.desde, marcas)}`)
      else if (pieza.vacia) salida.push(' ')
      continue
    }
    if (pieza.tipo === 'crudo') {
      if (pieza.nombre === 'style') salida.push(`<style>${estiloSeguro(pieza.texto)}</style>`)
      continue
    }
    const { nombre, atributos } = pieza
    if (pieza.tipo === 'cierra') {
      if (nombre === 'button') salida.push('</span>')
      if (nombre === 'a') {
        const aviso = abiertas.findLast((abierta) => abierta.nombre === 'a')?.aviso
        salida.push('</a>')
        if (aviso) salida.push(`<span class="sgv-destino sgv-${aviso.nivel}">va a ${escapar(aviso.host)}</span>`)
      } else if (PERMITIDAS.has(nombre) && !SIN_CIERRE.has(nombre)) salida.push(`</${nombre}>`)
      const indice = abiertas.findLastIndex((abierta) => abierta.nombre === nombre)
      if (indice !== -1) abiertas.splice(indice)
      continue
    }
    if ((nombre === 'a' || nombre === 'area') && atributos.href) numeroDeEnlace += 1
    if (nombre === 'a') {
      const aviso = atributos.href ? enlaces.find((enlace) => enlace.indice === numeroDeEnlace) : null
      abiertas.push({ nombre, aviso })
      salida.push(etiqueta('a', atributos))
    } else if (nombre === 'img') salida.push(dibujarFoto(atributos, imagenes))
    else if (nombre === 'input' || nombre === 'select' || nombre === 'textarea') salida.push(dibujarCampo(nombre, atributos, numeroDelCampo))
    else if (nombre === 'button') {
      abiertas.push({ nombre })
      salida.push('<span class="sgv-boton">')
    } else if (nombre === 'body') {
      const fondo = estiloSeguro([atributos.style, atributos.bgcolor ? `background-color:${atributos.bgcolor}` : ''].filter(Boolean).join(';'))
      if (fondo) salida.push(`<div style="${escapar(fondo)}">`)
    } else if (PERMITIDAS.has(nombre)) {
      if (!SIN_CIERRE.has(nombre)) abiertas.push({ nombre })
      salida.push(etiqueta(nombre, atributos))
    }
  }
  return salida.join('')
}

const ESTILO = `
  :root { color-scheme: light }
  html, body { margin: 0; background: #ffffff; color: #1f2937 }
  body { padding: 20px; font: 15px/1.55 system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif; overflow-wrap: anywhere }
  img { max-width: 100% }
  table { max-width: 100% }
  a { color: #1d4ed8; text-decoration: underline; cursor: default }
  a[style*="padding"] { display: inline-block }
  .sgv-texto { margin: 0; font: inherit; white-space: pre-wrap }
  .sgv-marca { padding: 1px 3px; border-radius: 4px; background: #fee2e2; color: #991b1b; box-shadow: 0 2px 0 #ef4444; -webkit-box-decoration-break: clone; box-decoration-break: clone }
  .sgv-marca[data-numero]::after { content: attr(data-numero); display: inline-block; min-width: 17px; height: 17px; margin-left: 4px; border-radius: 9px; background: #dc2626; color: #ffffff; font: 700 11px/17px system-ui, sans-serif; text-align: center; vertical-align: 2px }
  .sgv-amarillo .sgv-marca, .sgv-marca.sgv-amarillo { background: #fef3c7; color: #92400e; box-shadow: 0 2px 0 #f59e0b }
  .sgv-destino { display: inline-block; margin: 2px 6px; padding: 2px 8px; border-radius: 999px; background: #fee2e2; color: #991b1b; font: 600 12px/1.5 ui-monospace, "JetBrains Mono", monospace; text-decoration: none }
  .sgv-destino.sgv-amarillo { background: #fef3c7; color: #92400e }
  .sgv-destino.sgv-gris { background: #e2e8f0; color: #334155 }
  .sgv-foto { display: inline-block; box-sizing: border-box; max-width: 100%; padding: 10px 14px; border: 1px dashed #94a3b8; border-radius: 8px; background: #f1f5f9; color: #475569; font: 13px/1.4 system-ui, sans-serif; text-decoration: none }
  .sgv-campo { position: relative; display: inline-block; box-sizing: border-box; min-width: 160px; margin: 4px 0; padding: 8px 12px; border: 1px solid #94a3b8; border-radius: 6px; background: #ffffff; color: #64748b }
  .sgv-boton { display: inline-block; margin: 4px 0; padding: 8px 16px; border-radius: 6px; background: #e2e8f0; color: #1f2937; font-weight: 600 }
  .sgv-casilla { display: inline-block; width: 14px; height: 14px; border: 1px solid #94a3b8; border-radius: 3px }
  @media (max-width: 600px) {
    body { padding: 12px }
    table, td, th, div, p, center { min-width: 0 !important; max-width: 100% !important }
    table[width], table[style*="width"] { width: 100% !important }
    td[width], th[width], td[style*="width"], th[style*="width"], div[style*="width"] { width: auto !important }
    img { height: auto !important }
  }
`

const POLITICA = "default-src 'none'; img-src data:; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'"

export function documentoSeguro(cuerpo, nivel = 'rojo') {
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${POLITICA}"><meta name="referrer" content="no-referrer"><meta name="viewport" content="width=device-width, initial-scale=1"><style>${ESTILO}</style></head><body class="sgv-${nivel}">${cuerpo}</body></html>`
}

function puntosPorSitio(enlaces) {
  const puntajes = new Map()
  for (const enlace of enlaces ?? []) {
    const host = enlace.host?.replace(/^www\./, '')
    puntajes.set(host, Math.max(enlace.puntuacion, puntajes.get(host) ?? 0))
  }
  return puntajes
}

function avisosDeEnlaces(correo, resultado) {
  const puntajes = puntosPorSitio(resultado.enlaces)
  const seHacePasar = (resultado.senales ?? []).some((senal) => ['cor_marca_ajena', 'cor_marca_personal', 'msj_se_hace_pasar'].includes(senal.id))
  const vistos = new Set()
  return (correo.lectura?.enlaces ?? [])
    .map((enlace, indice) => {
      if (enlace.oculto || !/^https?:/i.test(enlace.href)) return null
      const mentira = correo.mentirosos.find((uno) => uno.href === enlace.href && uno.desde === enlace.desde && !uno.deEnvios)
      const host = mentira?.real ?? hostDe(sacarEnvoltorio(enlace.href))
      const puntos = Math.max(puntajes.get(host) ?? 0, puntosAlAbrir(host, resultado))
      const ajeno = seHacePasar && !esDominioOficial(dominioBase(host))
      const nivel = mentira || puntos >= 55 || (ajeno && resultado.nivel === 'rojo') ? 'rojo' : puntos >= 20 || ajeno ? 'amarillo' : 'gris'
      if (!host || (nivel === 'gris' && (resultado.nivel === 'verde' || vistos.has(host)))) return null
      vistos.add(host)
      return { indice, host, nivel, desde: enlace.desde, hasta: enlace.hasta, mentira: Boolean(mentira) }
    })
    .filter(Boolean)
}

function hostDe(direccion) {
  try {
    return new URL(direccion).hostname.toLowerCase().replace(/^www\./, '')
  } catch {
    return ''
  }
}

export function armarVistaCorreo(resultado, numeros = new Map()) {
  const { correo } = resultado
  if (!correo) return null
  const enCuerpo = marcasDeEvidencias(resultado.evidencias, numeros, { desde: correo.desfase })
  const avisos = avisosDeEnlaces(correo, resultado)
  const mentira = (resultado.senales ?? []).find((senal) => senal.id === 'cor_enlace_mentiroso')
  const deEnlaces = avisos
    .filter((aviso) => aviso.mentira && mentira && aviso.hasta > aviso.desde)
    .map((aviso) => ({ desde: aviso.desde, hasta: aviso.hasta, enlace: aviso.host, numero: numeroDe(numeros, mentira.texto), texto: mentira.texto }))
  const marcas = elegirMarcas([...deEnlaces, ...enCuerpo])
  const formulario = (resultado.senales ?? []).find((senal) => senal.id === 'cor_formulario_clave')
  const numeroDelCampo = formulario ? numeroDe(numeros, formulario.texto) : null
  const cuerpo = correo.lectura
    ? dibujarHtml(correo.lectura, { marcas, enlaces: avisos, imagenes: correo.imagenes, numeroDelCampo })
    : `<pre class="sgv-texto">${conMarcas(correo.cuerpo, 0, marcas)}</pre>`
  const asunto = correo.asunto ? partirConMarcas(correo.asunto, marcasDeEvidencias(resultado.evidencias, numeros, { hasta: correo.asunto.length })) : []
  const fotosAfuera = (correo.lectura?.imagenes ?? []).some((imagen) => /^https?:/i.test(imagen.src) && !imagen.oculta && !(imagen.ancho <= 3))
  return { documento: documentoSeguro(cuerpo, resultado.nivel === 'amarillo' ? 'amarillo' : 'rojo'), asunto, fotosAfuera, marcas: marcas.length }
}

const DEL_REMITENTE = new Set([
  'cor_marca_ajena',
  'cor_marca_personal',
  'cor_area_personal',
  'cor_otra_direccion',
  'cor_dominio_parecido',
  'cor_dominio_barato',
  'cor_dominio_nuevo',
  'cor_sin_remitente',
  'cor_dmarc',
  'cor_spf',
  'cor_dkim',
  'cor_varios',
])

function partirDireccion(quien) {
  return { usuario: quien?.email ? quien.email.slice(0, quien.email.lastIndexOf('@') + 1) : '', dominio: quien?.dominio ?? '' }
}

export function remitenteParaVer(resultado, numeros = new Map()) {
  const { de, verificado = false, para, responderA, fecha } = resultado?.correo ?? {}
  const propios = (resultado?.senales ?? [])
    .filter((senal) => DEL_REMITENTE.has(senal.id))
    .map((senal) => numeroDe(numeros, senal.texto))
    .filter(Boolean)
  const contesta = (resultado?.senales ?? []).find((senal) => senal.id === 'cor_responde_otro')
  const dia = fecha ? new Date(fecha) : null
  return {
    nombre: de?.nombre || de?.email || 'Sin remitente',
    ...partirDireccion(de),
    verificado,
    numero: propios.length ? Math.min(...propios) : null,
    para: para?.email ?? '',
    respuesta: contesta && responderA?.email ? { ...partirDireccion(responderA), numero: numeroDe(numeros, contesta.texto) } : null,
    fecha: dia && !Number.isNaN(dia.getTime()) ? dia.toLocaleDateString('es-AR', { day: 'numeric', month: 'long', year: 'numeric' }) : '',
  }
}
