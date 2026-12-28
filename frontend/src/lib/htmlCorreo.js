import { finDeCorrida, tablaDe } from './corridas.js'

const ENTIDADES = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0', iexcl: '¡', cent: '¢', pound: '£', yen: '¥', sect: '§', copy: '©',
  laquo: '«', raquo: '»', reg: '®', deg: '°', plusmn: '±', acute: '´', micro: 'µ', para: '¶', middot: '·', ordm: 'º', ordf: 'ª',
  frac14: '¼', frac12: '½', frac34: '¾', iquest: '¿', Aacute: 'Á', Eacute: 'É', Iacute: 'Í', Oacute: 'Ó', Uacute: 'Ú', Ntilde: 'Ñ',
  Uuml: 'Ü', aacute: 'á', eacute: 'é', iacute: 'í', oacute: 'ó', uacute: 'ú', ntilde: 'ñ', uuml: 'ü', agrave: 'à', egrave: 'è',
  ccedil: 'ç', Ccedil: 'Ç', atilde: 'ã', otilde: 'õ', acirc: 'â', ecirc: 'ê', ocirc: 'ô', szlig: 'ß', times: '×', divide: '÷',
  euro: '€', trade: '™', hellip: '…', ndash: '–', mdash: '—', lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”', sbquo: '‚', bdquo: '„',
  bull: '•', lsaquo: '‹', rsaquo: '›', larr: '←', rarr: '→', uarr: '↑', darr: '↓', check: '✓', hearts: '♥', zwnj: '\u200c', zwj: '\u200d',
  ensp: '\u2002', emsp: '\u2003', thinsp: '\u2009', shy: '\u00ad', lrm: '\u200e', rlm: '\u200f', minus: '−', infin: '∞', colon: ':',
  period: '.', commat: '@', sol: '/', lowbar: '_', num: '#', excl: '!', quest: '?', dollar: '$', percnt: '%', equals: '=', hyphen: '‐', tab: '\t', newline: '\n',
}

export function decodificarEntidades(texto) {
  return String(texto ?? '').replace(/&(?:#x([0-9a-f]{1,6})|#(\d{1,7})|([a-z][a-z0-9]{1,9}));?/gi, (todo, hexa, decimal, nombre) => {
    if (nombre) return ENTIDADES[nombre] ?? ENTIDADES[nombre.toLowerCase()] ?? todo
    const codigo = hexa ? Number.parseInt(hexa, 16) : Number(decimal)
    if (!codigo || codigo > 0x10ffff || (codigo >= 0xd800 && codigo <= 0xdfff)) return ''
    return String.fromCodePoint(codigo)
  })
}

const VACIOS = new Set(['area', 'base', 'basefont', 'bgsound', 'br', 'col', 'embed', 'frame', 'hr', 'img', 'input', 'keygen', 'link', 'meta', 'param', 'source', 'track', 'wbr'])
const CRUDOS = new Set(['script', 'style', 'title', 'xmp', 'noembed', 'noframes', 'template'])
const BLOQUES = new Set([
  'address', 'article', 'aside', 'blockquote', 'body', 'center', 'dd', 'div', 'dl', 'dt', 'fieldset', 'figcaption', 'figure', 'footer', 'form',
  'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'header', 'hr', 'li', 'main', 'nav', 'ol', 'p', 'pre', 'section', 'table', 'tbody', 'tfoot', 'thead', 'tr', 'ul',
])
const CELDAS = new Set(['td', 'th', 'caption', 'button', 'option', 'label'])
const SE_CIERRAN_SOLOS = {
  p: new Set(['p', 'div', 'table', 'ul', 'ol', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'blockquote', 'form', 'section']),
  li: new Set(['li']),
  td: new Set(['td', 'th', 'tr']),
  th: new Set(['td', 'th', 'tr']),
  tr: new Set(['tr', 'tbody', 'tfoot']),
  option: new Set(['option']),
  dt: new Set(['dt', 'dd']),
  dd: new Set(['dt', 'dd']),
}

function leerAtributos(texto) {
  const atributos = {}
  for (const hallado of texto.matchAll(/([^\s"'<>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'<>`]+)))?/g)) {
    const nombre = hallado[1].toLowerCase()
    if (!(nombre in atributos)) atributos[nombre] = decodificarEntidades(hallado[2] ?? hallado[3] ?? hallado[4] ?? '')
  }
  return atributos
}

function finDeEtiqueta(html, desde) {
  let comilla = ''
  for (let i = desde; i < html.length; i += 1) {
    const letra = html[i]
    if (comilla) {
      if (letra === comilla) comilla = ''
    } else if (letra === '"' || letra === "'") {
      if (/=\s*$/.test(html.slice(Math.max(desde, i - 4), i))) comilla = letra
    } else if (letra === '>') return i
  }
  return -1
}

export function trozos(html) {
  const salida = []
  let i = 0
  const agregarTexto = (texto) => {
    if (texto) salida.push({ tipo: 'texto', texto })
  }
  while (i < html.length) {
    const menor = html.indexOf('<', i)
    if (menor === -1) {
      agregarTexto(html.slice(i))
      break
    }
    agregarTexto(html.slice(i, menor))
    if (html.startsWith('<!--', menor)) {
      const fin = html.indexOf('-->', menor + 4)
      i = fin === -1 ? html.length : fin + 3
      continue
    }
    if (!/^<[/!?a-z]/i.test(html.slice(menor, menor + 2))) {
      agregarTexto('<')
      i = menor + 1
      continue
    }
    const fin = finDeEtiqueta(html, menor + 1)
    if (fin === -1) break
    const dentro = html.slice(menor + 1, fin)
    i = fin + 1
    if (/^[!?]/.test(dentro)) continue
    const cierra = dentro.startsWith('/')
    const nombre = dentro.match(/^\/?\s*([a-z][a-z0-9:-]*)/i)?.[1]?.toLowerCase()
    if (!nombre) continue
    if (cierra) {
      salida.push({ tipo: 'cierra', nombre })
      continue
    }
    const atributos = leerAtributos(dentro.slice(nombre.length))
    salida.push({ tipo: 'abre', nombre, atributos })
    if (CRUDOS.has(nombre)) {
      const cierre = new RegExp(`</${nombre}\\s*>`, 'i')
      const resto = html.slice(i)
      const hallado = resto.match(cierre)
      const contenido = hallado ? resto.slice(0, hallado.index) : resto
      salida.push({ tipo: 'crudo', nombre, texto: contenido, datos: /json|template/i.test(atributos.type ?? '') }, { tipo: 'cierra', nombre })
      i += hallado ? hallado.index + hallado[0].length : resto.length
    }
  }
  return salida
}

const OCULTA = /(?:^|[;{\s])(?:display\s*:\s*none|visibility\s*:\s*hidden|mso-hide\s*:\s*all|font-size\s*:\s*[01](?:\.\d+)?(?:px|pt|em|%)?\s*(?:!important)?\s*(?:;|$)|opacity\s*:\s*0(?:\.0+)?\s*(?:!important)?\s*(?:;|$)|(?:max-)?height\s*:\s*0(?:px)?\s*(?:!important)?\s*;[^}]*overflow\s*:\s*hidden|overflow\s*:\s*hidden[^}]*;\s*(?:max-)?height\s*:\s*0)/i

function finDeLaRegla(css, desde) {
  let nivel = 0
  for (let i = desde; i < css.length; i += 1) {
    const letra = css[i]
    if (letra === '{') nivel += 1
    else if (letra === ';' && nivel === 0) return i + 1
    else if (letra === '}' && nivel > 0) {
      nivel -= 1
      if (nivel === 0) return i + 1
    }
  }
  return css.length
}

function sinBloquesAnidados(css) {
  const partes = []
  let lugar = 0
  for (let arroba = css.indexOf('@'); arroba !== -1; arroba = css.indexOf('@', lugar)) {
    partes.push(css.slice(lugar, arroba))
    lugar = finDeLaRegla(css, arroba)
  }
  return partes.join('') + css.slice(lugar)
}

function clasesOcultas(css) {
  const clases = new Set()
  for (const [, selectores, reglas] of sinBloquesAnidados(css.replace(/\/\*[\s\S]*?\*\//g, '')).matchAll(/(?<![^{}])([^{}]+)\{([^{}]*)\}/g)) {
    if (!OCULTA.test(reglas)) continue
    for (const selector of selectores.split(',')) {
      const clase = selector.trim().match(/^(?:[a-z]+)?\.([\w-]+)$/i)?.[1]
      if (clase) clases.add(clase)
    }
  }
  return clases
}

function estaOculta(atributos, clases) {
  if ('hidden' in atributos || OCULTA.test(atributos.style ?? '')) return true
  return (atributos.class ?? '').split(/\s+/).some((clase) => clases.has(clase))
}

const SIN_SITIO = 'https://sin-sitio.invalid/'

function direccionWeb(direccion, base) {
  try {
    const { protocol, host, href } = new URL(direccion, base)
    return /^https?:$/.test(protocol) && host !== 'sin-sitio.invalid' ? href : null
  } catch {
    return null
  }
}

export function direccionCompleta(direccion, base = null) {
  const texto = String(direccion ?? '').trim()
  if (!texto || /^https?:\/\/[^\s\\/]\S*$/i.test(texto)) return texto
  if (base) return direccionWeb(texto, base) ?? texto
  return direccionWeb(/^www\.[^\s/]+\.[a-z]{2,}/i.test(texto) ? `http://${texto}` : texto) ?? direccionWeb(texto, SIN_SITIO) ?? texto
}

const LARGO_LEIDO = 4_000_000
const DATO_ADENTRO = /data:[\w/+.-]{3,60};base64,/gi
const BASE64 = tablaDe(/[\w+/=]/)
const DATO_GRANDE = 1000

function hastaDonde(html, maximo) {
  if (html.length <= maximo) return html.length
  let leido = 0
  let lugar = 0
  for (const { index, 0: dato } of html.matchAll(DATO_ADENTRO)) {
    if (leido + index - lugar >= maximo) break
    const desde = index + dato.length
    const hasta = finDeCorrida(html, desde, BASE64)
    if (hasta - desde < DATO_GRANDE) continue
    leido += index - lugar
    lugar = hasta
  }
  return Math.min(html.length, lugar + maximo - leido)
}

const MARCOS = { iframe: 'src', frame: 'src', embed: 'src', object: 'data' }

export function leerHtml(html, { maximo = LARGO_LEIDO } = {}) {
  const entero = String(html ?? '')
  const fin = hastaDonde(entero, maximo)
  const piezas = trozos(entero.slice(0, fin))
  const clases = clasesOcultas(piezas.filter((pieza) => pieza.tipo === 'crudo' && pieza.nombre === 'style').map((pieza) => pieza.texto).join('\n'))
  const pila = []
  const enlaces = []
  const formularios = []
  const imagenes = []
  const campos = []
  const ocultos = []
  const marcos = []
  const partes = []
  let largo = 0
  let ultima = '\n'
  let pendiente = ''
  let scripts = 0
  let refresco = null
  let base = null
  let enlace = null
  let ocultas = 0

  const cortar = (separador) => {
    if (separador === '\n\n' || !pendiente) pendiente = separador
    else if (separador === '\n') pendiente = pendiente.startsWith('\n') ? '\n\n' : '\n'
  }
  const escribir = (texto) => {
    partes.push(texto)
    largo += texto.length
    ultima = texto.at(-1)
  }
  const cerrarHasta = (indice) => {
    while (pila.length > indice) {
      const cerrada = pila.pop()
      if (cerrada.oculta) ocultas -= 1
      if (cerrada.enlace) {
        cerrada.enlace.hasta = Math.max(largo, cerrada.enlace.desde)
        enlace = null
      }
    }
  }
  const abrir = (nombre, atributos, propio = null) => {
    const oculta = estaOculta(atributos, clases)
    if (oculta) ocultas += 1
    pila.push({ nombre, oculta, enlace: propio })
  }

  for (const pieza of piezas) {
    if (pieza.tipo === 'texto') {
      const limpio = decodificarEntidades(pieza.texto).replace(/[ \t\r\n\f\u00a0\u2002\u2003\u2009]+/g, ' ')
      if (ocultas > 0) {
        if (limpio.trim()) ocultos.push(limpio.trim())
        continue
      }
      if (limpio === ' ') {
        if (!pendiente) pendiente = ' '
        pieza.vacia = true
        continue
      }
      if (!limpio) continue
      if (pendiente && largo) escribir(pendiente)
      pendiente = ''
      const inicial = /\s/.test(ultima) ? limpio.replace(/^ /, '') : limpio
      pieza.desde = largo
      pieza.limpio = inicial
      escribir(inicial)
      pieza.hasta = largo
      if (enlace && enlace.desde === null) enlace.desde = pieza.desde
      continue
    }
    if (pieza.tipo === 'crudo') {
      if (pieza.nombre === 'script' && !pieza.datos) scripts += 1
      continue
    }
    const { nombre } = pieza
    if (pieza.tipo === 'cierra') {
      const indice = pila.findLastIndex((abierta) => abierta.nombre === nombre)
      if (indice !== -1) cerrarHasta(indice)
      if (BLOQUES.has(nombre)) cortar('\n\n')
      else if (CELDAS.has(nombre)) cortar(' ')
      continue
    }

    const { atributos } = pieza
    const solo = pila.at(-1)
    if (solo && SE_CIERRAN_SOLOS[solo.nombre]?.has(nombre)) cerrarHasta(pila.length - 1)
    if (BLOQUES.has(nombre)) cortar('\n\n')
    else if (nombre === 'br') cortar('\n')
    else if (CELDAS.has(nombre)) cortar(' ')
    if (Object.keys(atributos).some((atributo) => /^on[a-z]+$/.test(atributo))) scripts += 1

    if (nombre === 'base' && atributos.href) base ??= atributos.href
    if (nombre === 'meta' && /refresh/i.test(atributos['http-equiv'] ?? '')) refresco = atributos.content?.match(/url\s*=\s*['"]?([^'"\s;]+)/i)?.[1] ?? refresco
    if (MARCOS[nombre] && atributos[MARCOS[nombre]]) marcos.push(atributos[MARCOS[nombre]])
    if (nombre === 'form') formularios.push({ accion: atributos.action ?? '', metodo: (atributos.method ?? 'get').toLowerCase() })
    if ((nombre === 'input' || nombre === 'textarea' || nombre === 'select') && (atributos.type ?? '').toLowerCase() !== 'hidden') {
      campos.push({ tipo: (atributos.type ?? nombre).toLowerCase(), nombre: `${atributos.name ?? ''} ${atributos.placeholder ?? ''} ${atributos.id ?? ''} ${atributos.autocomplete ?? ''}`.toLowerCase().trim(), oculto: ocultas > 0 })
    }
    if (nombre === 'img') {
      const medida = (valor) => Number.parseInt(valor ?? '', 10)
      imagenes.push({ src: atributos.src ?? '', alt: atributos.alt ?? '', ancho: medida(atributos.width), alto: medida(atributos.height), enlace: enlace?.href ?? null, oculta: ocultas > 0 })
      if (enlace) enlace.imagen = true
    }
    if ((nombre === 'a' || nombre === 'area') && atributos.href) {
      const nuevo = { href: atributos.href.trim(), desde: null, hasta: 0, texto: '', imagen: nombre === 'area', oculto: ocultas > 0 }
      enlaces.push(nuevo)
      if (nombre === 'a') {
        enlace = nuevo
        abrir(nombre, atributos, nuevo)
      }
      continue
    }
    if (!VACIOS.has(nombre)) abrir(nombre, atributos)
  }
  cerrarHasta(0)
  const texto = partes.join('')
  const desdeDonde = base === null ? null : direccionWeb(base, SIN_SITIO)
  const completa = (direccion) => direccionCompleta(direccion, desdeDonde)
  for (const hallado of enlaces) {
    if (hallado.desde === null) Object.assign(hallado, { desde: 0, hasta: 0 })
    hallado.texto = texto.slice(hallado.desde, hallado.hasta).trim()
    hallado.href = completa(hallado.href)
  }
  return {
    texto,
    piezas,
    enlaces,
    formularios: formularios.map((formulario) => ({ ...formulario, accion: completa(formulario.accion) })),
    campos,
    imagenes,
    marcos: marcos.map(completa),
    oculto: ocultos.join(' '),
    scripts,
    refresco: refresco && completa(refresco),
    cortado: fin < entero.length,
  }
}
