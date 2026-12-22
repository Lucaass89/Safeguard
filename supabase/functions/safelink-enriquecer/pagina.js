const TEXTO_CORTO = 220
const RECURSOS = 8

const ES_CLAVE = /^(?:password|passwd|pass|pwd|clave|contrasena|contraseña|otp|pin|token)$/i
const ES_TARJETA = /cvv|cvc2?\b|\bcsc\b|card[-_ ]?num|cc[-_](?:number|csc|exp)|numero[-_ ]?(?:de[-_ ]?)?(?:la[-_ ]|tu[-_ ])?tarjeta|número de (?:la |tu )?tarjeta/i
const PIDE_DATOS = /\b(?:contrase[nñ]a|clave|cbu|cvu|cvv|n[uú]mero de tarjeta|dni)\b/i
const MANDA_A_BOT = /api\.telegram\.org\/bot|discord(?:app)?\.com\/api\/webhooks\//i
const COPIA = /clipboard\s*\.\s*writetext|execcommand\(\s*["']copy["']/i
const ORDEN = /powershell|mshta|cmd(?:\.exe)?\s*\/c|conhost|certutil|curl\s+-[a-z]|(?:win(?:dows)?|⊞)\s*\+\s*r\b|tecla (?:de )?windows/i
const PEGAR = /ctrl|control|peg[aá]|paste|win(?:dows)?\s*\+\s*r|ejecutar|\brun\b/i
const ESCONDIDA =
  /document\.write\s*\(\s*(?:unescape|atob|decodeuricomponent)\s*\(|eval\s*\(\s*(?:unescape|atob|decodeuricomponent|string\.fromcharcode|function\s*\(p\s*,\s*a\s*,\s*c\s*,\s*k)|(?:%[0-9a-f]{2}){200}/i
const SALTA = /location(?:\.(?:href|replace|assign))?\s*(?:=|\()\s*["'`](https?:\/\/[^"'`\s]+)/i
const ABRE_OTRO = /(?:location\.(?:href|replace|assign)|window\.open)\s*\(\s*["'](https?:\/\/[^"']+)/i
const COPIADA = /(?:saved from url\s*=\s*\(\d+\)\s*|mirrored from\s+)(?:https?:\/\/)?([a-z0-9-]{1,63}(?:\.[a-z0-9-]{1,63}){1,6})/i
const REFRESCO = /^\s*[\d.]*\s*[;,\s]\s*(?:url\s*=\s*)?["']?([^"'\s]+)/i
const DE_CONTROL = /challenges\.cloudflare\.com|hcaptcha\.com\/1\/api|recaptcha\/(?:api|enterprise)\.js(?!\?(?:[^"'\s]*&)?render=6)|captcha-delivery\.com|_Incapsula_Resource/i
const ENTERO = /(?:width|height)\s*:\s*100(?:%|vh|vw)/i
const BOLETINES =
  /(?:^|\.)(?:list-manage\.com|mailchimp\.com|sendinblue\.com|brevo\.com|sibforms\.com|envialosimple\.com|donweb\.com|perfit\.com\.ar|google\.com|bing\.com|duckduckgo\.com|paypal\.com|mercadopago\.com(?:\.ar)?)$/i
const PELIGROSOS = /\.(?:apk|xapk|apks|exe|scr|pif|bat|cmd|msi|msix|appx|dll|hta|lnk|iso|img|vhdx?|dmg|pkg|js|jse|vbs|vbe|wsf|ps1|jar|reg|mobileconfig|docm|xlsm|pptm|one)(?:$|[?#\s"';])/i
const TIPOS_PELIGROSOS =
  /android\.package-archive|x-msdownload|x-msdos-program|x-msi|x-dosexec|portable-executable|x-apple-aspen-config|x-ms-shortcut|x-iso9660|java-archive|hta\b|x-bat|x-sh\b|x-apple-diskimage/i

const NOMBRE = /\/?([a-z][a-z0-9:-]{0,30})/iy
const SEPARADOR = /[\s/=]*/y
const ATRIBUTO = /([^\s/>=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]*)))?/y
const FIN_COMENTARIO = /--!?>/g
const CRUDOS = Object.fromEntries(
  ['script', 'style', 'noscript', 'title', 'textarea', 'xmp', 'noembed', 'noframes'].map((nombre) => [nombre, new RegExp(`</${nombre}(?=[\\s/>])`, 'gi')]),
)
const DE_CORRIDO = new Set(['a', 'b', 'i', 'em', 'strong', 'span', 'font', 'u', 's', 'small', 'big', 'mark', 'bdi', 'bdo', 'wbr'])
const NO_SE_LLENAN = /^(?:hidden|submit|button|image|reset|checkbox|radio)$/i

export const PAGINA_VACIA = {
  titulo: null,
  encabezado: null,
  logo: null,
  formulario_clave: false,
  formulario_tarjeta: false,
  archivo_peligroso: false,
  meta_destino: null,
  formulario_otro: null,
  script_otro: null,
  iframe_otro: null,
  iframe_entero: false,
  pide_datos: false,
  manda_a_bot: false,
  pega_orden: false,
  control: false,
  escondida: false,
  copiada_de: null,
  recursos_de: [],
}

const ENTIDADES = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  aacute: 'á',
  eacute: 'é',
  iacute: 'í',
  oacute: 'ó',
  uacute: 'ú',
  ntilde: 'ñ',
  iexcl: '¡',
  iquest: '¿',
  copy: '©',
  reg: '®',
  middot: '·',
  ndash: '–',
  mdash: '—',
}

export function sinEntidades(texto) {
  return String(texto ?? '').replace(/&(?:#x([0-9a-f]{1,6})|#(\d{1,7})|([a-z]{2,8}));/gi, (entera, hexa, decimal, nombre) => {
    if (nombre) return ENTIDADES[nombre.toLowerCase()] ?? entera
    const codigo = parseInt(hexa ?? decimal, hexa ? 16 : 10)
    return codigo > 31 && codigo < 0x110000 ? String.fromCodePoint(codigo) : ' '
  })
}

const enLinea = (texto) => sinEntidades(texto).replace(/\s+/g, ' ').trim()

function leerEtiqueta(texto, desde) {
  NOMBRE.lastIndex = desde + 1
  const nombre = NOMBRE.exec(texto)
  if (!nombre) return null
  const atributos = Object.create(null)
  let lugar = NOMBRE.lastIndex
  while (lugar < texto.length) {
    SEPARADOR.lastIndex = lugar
    SEPARADOR.exec(texto)
    lugar = SEPARADOR.lastIndex
    if (lugar >= texto.length || texto[lugar] === '>') break
    ATRIBUTO.lastIndex = lugar
    const hallado = ATRIBUTO.exec(texto)
    lugar = ATRIBUTO.lastIndex
    atributos[hallado[1].toLowerCase()] ??= sinEntidades(hallado[2] ?? hallado[3] ?? hallado[4] ?? '').trim()
  }
  return { nombre: nombre[1].toLowerCase(), cierra: texto[desde + 1] === '/', atributos, hasta: lugar + 1 }
}

function recorrer(texto, { alTexto, alComentario, alCrudo, alEtiqueta }) {
  let lugar = 0
  while (lugar < texto.length) {
    const abre = texto.indexOf('<', lugar)
    if (abre < 0) return alTexto(texto.slice(lugar))
    if (abre > lugar) alTexto(texto.slice(lugar, abre))
    if (texto.startsWith('<!--', abre)) {
      FIN_COMENTARIO.lastIndex = abre + 2
      const fin = FIN_COMENTARIO.exec(texto)
      alComentario(texto.slice(abre + 4, Math.min(fin?.index ?? texto.length, abre + 604)))
      if (!fin) return
      lugar = FIN_COMENTARIO.lastIndex
      continue
    }
    if (texto[abre + 1] === '!' || texto[abre + 1] === '?') {
      const fin = texto.indexOf('>', abre)
      if (fin < 0) return
      lugar = fin + 1
      continue
    }
    const etiqueta = leerEtiqueta(texto, abre)
    if (!etiqueta) {
      alTexto('<')
      lugar = abre + 1
      continue
    }
    lugar = etiqueta.hasta
    alEtiqueta(etiqueta)
    const cierre = etiqueta.cierra ? null : CRUDOS[etiqueta.nombre]
    if (cierre) {
      cierre.lastIndex = lugar
      const fin = cierre.exec(texto)?.index ?? texto.length
      alCrudo(etiqueta, texto.slice(lugar, fin))
      lugar = fin
    }
  }
}

function llevaA(crudo, base, propio) {
  if (!crudo) return null
  try {
    const destino = new URL(crudo, base)
    const web = destino.protocol === 'http:' || destino.protocol === 'https:'
    return web && destino.hostname !== propio ? destino : null
  } catch {
    return null
  }
}

export function esArchivoPeligroso(tipo, disposicion, url) {
  let ruta = ''
  try {
    ruta = decodeURIComponent(new URL(url).pathname)
  } catch {
    ruta = String(url ?? '')
  }
  const esDeLaPagina = /html|text\/(?:javascript|plain)|application\/(?:x-)?javascript/i.test(tipo)
  return PELIGROSOS.test(String(disposicion ?? '')) || (PELIGROSOS.test(ruta) && !esDeLaPagina) || TIPOS_PELIGROSOS.test(tipo)
}

export function leerPagina(crudo, url) {
  const texto = String(crudo ?? '')
  const propio = new URL(url).hostname
  const visible = []
  const guiones = []
  const comentarios = []
  const formularios = []
  const titulos = []
  const recursos = new Set()
  const hallado = { titulo: null, sitio: '', logo: null, refresco: null, marco: null, marcoEntero: false, clave: false, tarjeta: false }
  let base = url
  let formulario = null
  let enTitular = false

  const otro = (direccion) => llevaA(direccion, base, propio)

  function mirarCampo({ nombre, atributos }) {
    if (nombre === 'button' || nombre === 'input') {
      const destino = otro(atributos.formaction)
      if (destino && formulario) formulario.destino = destino.hostname
    }
    if (nombre === 'button' || NO_SE_LLENAN.test(atributos.type ?? '')) return
    const senas = [atributos.name, atributos.id, atributos.autocomplete, atributos.placeholder, atributos['aria-label']].map((sena) => (sena ?? '').slice(0, 120))
    const clave = /^password$/i.test(atributos.type ?? '') || ES_CLAVE.test(atributos.name ?? '')
    const tarjeta = ES_TARJETA.test(senas.join(' '))
    hallado.clave ||= clave
    hallado.tarjeta ||= tarjeta
    if (formulario && (clave || tarjeta)) formulario.sensible = true
  }

  function mirarMeta(atributos) {
    if (/^refresh$/i.test(atributos['http-equiv'] ?? '')) hallado.refresco ??= (atributos.content ?? '').slice(0, 2048).match(REFRESCO)?.[1] ?? null
    if (/^og:site_name$/i.test(atributos.property ?? atributos.name ?? '')) hallado.sitio ||= atributos.content ?? ''
  }

  function mirarRecurso({ nombre, atributos }) {
    if (nombre === 'link' && !/icon|stylesheet/i.test(atributos.rel ?? '')) return
    const destino = recursos.size < RECURSOS ? otro(atributos.src ?? atributos.href) : null
    if (destino) recursos.add(destino.hostname)
    const parece = `${atributos.alt ?? ''} ${atributos.class ?? ''} ${atributos.id ?? ''} ${(atributos.src ?? '').slice(0, 300)}`
    if (nombre === 'img' && atributos.alt && /logo|brand|marca/i.test(parece)) hallado.logo ??= atributos.alt
  }

  recorrer(texto, {
    alTexto(parte) {
      visible.push(parte)
      if (enTitular) titulos[titulos.length - 1] += parte.slice(0, 200)
    },
    alComentario(parte) {
      if (comentarios.length < 40) comentarios.push(parte)
    },
    alCrudo({ nombre, atributos }, adentro) {
      if (nombre === 'title') hallado.titulo ??= adentro.slice(0, 400)
      if (nombre === 'script' && !/json|template/i.test(atributos.type ?? '')) guiones.push(adentro)
    },
    alEtiqueta(etiqueta) {
      const { nombre, cierra, atributos } = etiqueta
      if (!DE_CORRIDO.has(nombre)) visible.push(' ')
      if (nombre === 'h1') {
        enTitular = !cierra && titulos.length < 2
        if (enTitular) titulos.push('')
      }
      if (nombre === 'form') {
        formulario = cierra ? null : (formulario ?? { destino: otro(atributos.action)?.hostname ?? null, sensible: false })
        if (formulario && !formularios.includes(formulario) && formularios.length < 40) formularios.push(formulario)
      }
      if (cierra) return
      if (nombre === 'base' && base === url) base = llevaA(atributos.href, url, null)?.href ?? url
      if (['input', 'textarea', 'select', 'button'].includes(nombre)) mirarCampo(etiqueta)
      if (nombre === 'meta') mirarMeta(atributos)
      if (nombre === 'img' || nombre === 'link') mirarRecurso(etiqueta)
      if (nombre === 'iframe' && !hallado.marco) {
        hallado.marco = otro(atributos.src)?.hostname ?? null
        hallado.marcoEntero = ENTERO.test(atributos.style ?? '') || [atributos.width, atributos.height].some((lado) => /^100(?:%|v[hw])$/i.test(lado ?? ''))
      }
    },
  })

  const letras = enLinea(visible.join(''))
  const codigo = guiones.join('\n')
  const chica = letras.length <= TEXTO_CORTO && !hallado.clave && !hallado.tarjeta
  const salto = hallado.refresco ?? (chica ? codigo.match(SALTA)?.[1] : null)
  const copiada = comentarios.map((parte) => parte.match(COPIADA)?.[1]?.toLowerCase()).find(Boolean) ?? null
  const sensible = formularios.find((uno) => uno.sensible && uno.destino)
  const primero = formularios[0]?.destino ?? null
  const encabezado = [hallado.sitio, ...titulos].map((parte) => enLinea(parte).slice(0, 120)).filter(Boolean)

  return {
    titulo: enLinea(hallado.titulo ?? '').slice(0, 140) || null,
    encabezado: [...new Set(encabezado)].join(' · ').slice(0, 300) || null,
    logo: enLinea(hallado.logo ?? '').slice(0, 80) || null,
    formulario_clave: hallado.clave,
    formulario_tarjeta: hallado.tarjeta,
    archivo_peligroso: false,
    meta_destino: otro(salto)?.href ?? null,
    formulario_otro: sensible?.destino ?? (primero && !BOLETINES.test(primero) ? primero : null),
    script_otro: otro(codigo.match(ABRE_OTRO)?.[1])?.hostname ?? null,
    iframe_otro: hallado.marco,
    iframe_entero: Boolean(hallado.marco && chica && hallado.marcoEntero),
    pide_datos: PIDE_DATOS.test(letras),
    manda_a_bot: MANDA_A_BOT.test(texto),
    pega_orden: COPIA.test(codigo) && ORDEN.test(`${letras}\n${codigo}`) && PEGAR.test(letras),
    control: chica && DE_CONTROL.test(texto),
    escondida: chica && ESCONDIDA.test(codigo),
    copiada_de: copiada && copiada !== propio ? copiada : null,
    recursos_de: [...recursos],
  }
}
