const LIMITE_PARTES = 1000
const LIMITE_NIVELES = 8
const LIMITE_CABECERAS = 400

const ALIAS = {
  de: 'from',
  para: 'to',
  asunto: 'subject',
  fecha: 'date',
  enviado: 'date',
  'enviado el': 'date',
  'fecha de envio': 'date',
  'creado el': 'date',
  'responder a': 'reply-to',
  'id del mensaje': 'message-id',
  sent: 'date',
}

const CONOCIDAS = new Set([
  ...Object.values(ALIAS),
  'cc', 'cco', 'bcc', 'return-path', 'received', 'delivered-to', 'mime-version', 'content-type', 'content-transfer-encoding',
  'content-disposition', 'authentication-results', 'arc-authentication-results', 'received-spf', 'dkim-signature', 'x-received', 'sender',
  'list-unsubscribe', 'x-mailer', 'spf', 'dkim', 'dmarc',
])

const sinTildes = (texto) => texto.normalize('NFD').replace(/\p{M}/gu, '')

export function bytesALatin(bytes) {
  let salida = ''
  for (let i = 0; i < bytes.length; i += 0x8000) salida += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000))
  return salida
}

export function latinABytes(texto) {
  const bytes = new Uint8Array(texto.length)
  for (let i = 0; i < texto.length; i += 1) bytes[i] = texto.charCodeAt(i) & 0xff
  return bytes
}

export function decodificarTexto(bytes, juego = '') {
  const pedido = juego.trim().toLowerCase().replace(/^["']|["']$/g, '')
  if (!pedido || pedido === 'us-ascii' || pedido === 'ascii') {
    try {
      return new TextDecoder('utf-8', { fatal: true }).decode(bytes)
    } catch {
      return new TextDecoder('windows-1252').decode(bytes)
    }
  }
  try {
    return new TextDecoder(pedido).decode(bytes)
  } catch {
    return new TextDecoder('windows-1252').decode(bytes)
  }
}

export function deBase64(texto) {
  const limpio = texto.replace(/-/g, '+').replace(/_/g, '/').replace(/[^A-Za-z0-9+/]/g, '')
  const entero = limpio.slice(0, limpio.length - (limpio.length % 4 === 1 ? 1 : 0))
  try {
    return latinABytes(atob(entero))
  } catch {
    return new Uint8Array()
  }
}

export function deQuotedPrintable(texto, { guionBajo = false } = {}) {
  const fuente = texto.replace(/(?<![ \t])[ \t]+(?=\r?\n)/g, '').replace(/=\r?\n/g, '')
  const bytes = []
  const codificador = new TextEncoder()
  for (let i = 0; i < fuente.length; i += 1) {
    const letra = fuente[i]
    if (letra === '=' && /^[0-9a-f]{2}$/i.test(fuente.slice(i + 1, i + 3))) {
      bytes.push(Number.parseInt(fuente.slice(i + 1, i + 3), 16))
      i += 2
    } else if (guionBajo && letra === '_') bytes.push(32)
    else if (fuente.charCodeAt(i) < 256) bytes.push(fuente.charCodeAt(i))
    else {
      const simbolo = String.fromCodePoint(fuente.codePointAt(i))
      bytes.push(...codificador.encode(simbolo))
      i += simbolo.length - 1
    }
  }
  return Uint8Array.from(bytes)
}

export function decodificarCabecera(valor) {
  const unido = String(valor ?? '').replace(/(=\?[^?\s]+\?[bq]\?[^?]*\?=)\s+(?==\?[^?\s]+\?[bq]\?)/gi, '$1')
  return unido.replace(/(?:=\?([^?\s]+)\?([bq])\?([^?]*)\?=)+/gi, (grupo) => {
    const tramos = [...grupo.matchAll(/=\?([^?\s]+)\?([bq])\?([^?]*)\?=/gi)]
    let salida = ''
    let juego = null
    let bytes = []
    const cerrar = () => {
      if (juego !== null) salida += decodificarTexto(Uint8Array.from(bytes), juego)
      bytes = []
    }
    for (const [, nombre, modo, datos] of tramos) {
      const propio = nombre.split('*')[0].toLowerCase()
      if (propio !== juego) cerrar()
      juego = propio
      const leidos = modo.toLowerCase() === 'b' ? deBase64(datos) : deQuotedPrintable(datos, { guionBajo: true })
      for (const byte of leidos) bytes.push(byte)
    }
    cerrar()
    return salida
  })
}

function leerParametros(texto) {
  const parametros = new Map()
  const partes = new Map()
  for (const hallado of texto.matchAll(/;\s*([\w!#$&^`{}~.+-]+)(\*\d+)?(\*)?\s*=\s*(?:"((?:[^"\\]|\\.)*)"|([^;\s]*[^;\s]))/g)) {
    const clave = hallado[1].toLowerCase()
    const valor = hallado[4] !== undefined ? hallado[4].replace(/\\(.)/g, '$1') : hallado[5]
    if (hallado[2]) {
      const lista = partes.get(clave) ?? []
      lista.push({ orden: Number(hallado[2].slice(1)), valor, extendido: Boolean(hallado[3]) })
      partes.set(clave, lista)
    } else if (hallado[3]) parametros.set(clave, deExtendido(valor))
    else if (!parametros.has(clave)) parametros.set(clave, decodificarCabecera(valor))
  }
  for (const [clave, lista] of partes) {
    lista.sort((a, b) => a.orden - b.orden)
    const unido = lista.map((parte) => parte.valor).join('')
    parametros.set(clave, lista.some((parte) => parte.extendido) ? deExtendido(unido) : unido)
  }
  return parametros
}

function deExtendido(valor) {
  const [, juego, datos] = valor.match(/^([^']*)'[^']*'(.*)$/s) ?? [null, 'utf-8', valor]
  const bytes = []
  for (let i = 0; i < datos.length; i += 1) {
    if (datos[i] === '%' && /^[0-9a-f]{2}$/i.test(datos.slice(i + 1, i + 3))) {
      bytes.push(Number.parseInt(datos.slice(i + 1, i + 3), 16))
      i += 2
    } else bytes.push(datos.charCodeAt(i) & 0xff)
  }
  return decodificarTexto(Uint8Array.from(bytes), juego)
}

function leerTipo(valor) {
  const texto = String(valor ?? '')
  const tipo = texto.split(';')[0].trim().toLowerCase()
  return { tipo, parametros: leerParametros(texto.includes(';') ? texto.slice(texto.indexOf(';')) : '') }
}

function nombreDeCabecera(linea) {
  const corte = linea.indexOf(':')
  if (corte < 1 || corte > 60) return null
  const escrito = linea.slice(0, corte).trim()
  const claro = sinTildes(escrito).toLowerCase()
  if (ALIAS[claro]) return { clave: ALIAS[claro], valor: linea.slice(corte + 1).trim() }
  if (!/^[\w-]+$/.test(escrito)) return null
  return { clave: claro, valor: linea.slice(corte + 1).trim() }
}

function conAcentos(texto, binario) {
  return binario && /[\u0080-\u00ff]/.test(texto) ? decodificarTexto(latinABytes(texto)) : texto
}

export function separarCabeceras(fuente, { binario = false } = {}) {
  const cabeceras = new Map()
  let posicion = 0
  let ultima = null
  let conocidas = 0
  let vistas = 0
  while (posicion < fuente.length && vistas < LIMITE_CABECERAS) {
    let fin = fuente.indexOf('\n', posicion)
    if (fin === -1) fin = fuente.length
    const linea = conAcentos(fuente.slice(posicion, fin).replace(/\r$/, ''), binario)
    if (!linea.trim()) {
      if (vistas > 0) {
        posicion = fin + 1
        break
      }
      posicion = fin + 1
      continue
    }
    if (vistas === 0 && /^>?From \S+@?\S* /.test(linea)) {
      posicion = fin + 1
      continue
    }
    if (ultima && /^[ \t]/.test(linea)) {
      const lista = cabeceras.get(ultima)
      lista[lista.length - 1] += ` ${linea.trim()}`
    } else {
      const leida = nombreDeCabecera(linea)
      if (!leida || (vistas > 0 && conocidas === vistas && !CONOCIDAS.has(leida.clave) && !leida.clave.includes('-'))) break
      if (CONOCIDAS.has(leida.clave)) conocidas += 1
      vistas += 1
      ultima = leida.clave
      cabeceras.set(leida.clave, [...(cabeceras.get(leida.clave) ?? []), leida.valor])
    }
    posicion = fin + 1
  }
  if (!conocidas) return { cabeceras: new Map(), cuerpo: 0 }
  return { cabeceras, cuerpo: Math.min(posicion, fuente.length) }
}

function partesDe(fuente, limite) {
  const marca = `--${limite}`
  const cortes = []
  let desde = 0
  while (desde <= fuente.length) {
    const lugar = fuente.indexOf(marca, desde)
    if (lugar === -1) break
    desde = lugar + marca.length
    if (lugar > 0 && fuente[lugar - 1] !== '\n') continue
    const cola = fuente.slice(desde, desde + 2)
    const finDeLinea = fuente.indexOf('\n', desde)
    cortes.push({ lugar, sigue: finDeLinea === -1 ? fuente.length : finDeLinea + 1, ultimo: cola === '--' })
    if (cola === '--') break
  }
  const partes = []
  for (let i = 0; i < cortes.length; i += 1) {
    if (cortes[i].ultimo) break
    const fin = cortes[i + 1]?.lugar ?? fuente.length
    partes.push(fuente.slice(cortes[i].sigue, fin).replace(/\r?\n$/, ''))
  }
  return partes
}

function cuerpoEnBytes(texto, codificacion) {
  const modo = String(codificacion ?? '').trim().toLowerCase()
  if (modo.startsWith('base64')) return deBase64(texto)
  if (modo.startsWith('quoted-printable')) return deQuotedPrintable(texto)
  return null
}

function leerParte(fuente, lectura, nivel) {
  if (nivel > LIMITE_NIVELES || lectura.partes.length >= LIMITE_PARTES) {
    lectura.incompleto = true
    return
  }
  const { cabeceras, cuerpo } = separarCabeceras(fuente, { binario: lectura.binario })
  leerContenido(cabeceras, fuente.slice(cuerpo), lectura, nivel)
}

function leerContenido(cabeceras, cuerpo, lectura, nivel) {
  const { binario } = lectura
  const { tipo, parametros } = leerTipo(cabeceras.get('content-type')?.[0])
  const limite = parametros.get('boundary')
  if (tipo.startsWith('multipart/') && limite) {
    const partes = partesDe(cuerpo, limite)
    for (const parte of partes) leerParte(parte, lectura, nivel + 1)
    if (partes.length) return
  }
  const disposicion = leerTipo(cabeceras.get('content-disposition')?.[0])
  const nombre = disposicion.parametros.get('filename') ?? parametros.get('name') ?? ''
  const bytes = cuerpoEnBytes(cuerpo, cabeceras.get('content-transfer-encoding')?.[0])
  const juego = parametros.get('charset') ?? ''
  lectura.partes.push({
    tipo: tipo || 'text/plain',
    nombre: nombre.split(/[/\\]/).pop().trim(),
    adjunta: disposicion.tipo === 'attachment' || (Boolean(nombre) && !/^text\/(?:plain|html)$/.test(tipo || 'text/plain')),
    cid: (cabeceras.get('content-id')?.[0] ?? '').replace(/^<|>$/g, '').trim(),
    get bytes() {
      if (bytes) return bytes
      return binario ? latinABytes(cuerpo) : new TextEncoder().encode(cuerpo)
    },
    get texto() {
      if (bytes) return decodificarTexto(bytes, juego)
      return binario ? decodificarTexto(latinABytes(cuerpo), juego) : cuerpo
    },
  })
}

const CORREO = /(?<![^\s<>"',;:()[\]\\])[^\s<>"',;:()[\]\\]+@[\p{L}\p{N}](?:[\p{L}\p{N}.-]*[\p{L}\p{N}])?/gu

export function leerDirecciones(valor) {
  const texto = decodificarCabecera(valor).replace(/\s+/g, ' ').trim()
  if (!texto) return []
  const salida = []
  let resto = texto
  for (const hallado of texto.matchAll(/<\s*([^<>\s]*@[^<>\s]*)\s*>/g)) {
    const corte = resto.indexOf(hallado[0])
    const nombre = resto.slice(0, corte).replace(/^[\s,;]+/, '').replace(/^"|"$/g, '').replace(/\\"/g, '"').trim()
    salida.push({ nombre: nombre.replace(/^["']+|(?<!["'])["']+$/g, '').trim(), email: hallado[1].toLowerCase(), dominio: hallado[1].split('@').pop().toLowerCase().replace(/\.$/, '') })
    resto = resto.slice(corte + hallado[0].length)
  }
  if (salida.length) return salida
  const sueltos = [...texto.matchAll(CORREO)].map((hallado) => hallado[0].toLowerCase())
  if (!sueltos.length) return [{ nombre: texto.replace(/^"|"$/g, ''), email: '', dominio: '' }]
  const nombre = texto.replace(CORREO, '').replace(/[<>()"[\]]/g, '').replace(/mailto:/gi, '').trim()
  return sueltos.map((email) => ({ nombre, email, dominio: email.split('@').pop() }))
}

const REENVIADO =
  /^[ \t>]*(?:-{2,}\s*(?:forwarded message|mensaje reenviado|mensaje original|original message|reenviado|begin forwarded message)\s*-{2,}|begin forwarded message:|inicio del mensaje reenviado:|_{20,})[ \t]*$/im

function cabecerasEnTexto(texto) {
  const lineas = texto.split('\n').slice(0, 14)
  const halladas = {}
  for (const cruda of lineas) {
    const linea = cruda.replace(/^[ \t>*]+/, '').replace(/\*/g, '')
    const leida = nombreDeCabecera(linea)
    if (leida && ['from', 'subject', 'date', 'to', 'reply-to'].includes(leida.clave) && !halladas[leida.clave]) halladas[leida.clave] = leida.valor
    else if (!leida && linea.trim() && Object.keys(halladas).length >= 2) break
  }
  return halladas.from ? halladas : null
}

export function reenviadoEn(texto) {
  const corte = String(texto ?? '').match(REENVIADO)
  if (!corte) return null
  const halladas = cabecerasEnTexto(texto.slice(corte.index + corte[0].length))
  if (!halladas) return null
  return { de: leerDirecciones(halladas.from)[0], asunto: halladas.subject ?? '', responderA: halladas['reply-to'] ? leerDirecciones(halladas['reply-to'])[0] : null }
}

function remitenteArriba(texto) {
  const lineas = texto.split('\n').slice(0, 8)
  for (const [indice, linea] of lineas.entries()) {
    const limpia = linea.trim()
    const conNombre = limpia.match(/^(.{0,80}?)\s*<\s*([^\s<>@]+@[^\s<>]+\.[^\s<>]+)\s*>/)
    const sola = limpia.match(/^([^\s<>@]+@[^\s<>@]+\.[a-z]{2,24})$/i)
    if (conNombre) return leerDirecciones(limpia.slice(0, conNombre[0].length))[0]
    if (sola) {
      const anterior = lineas[indice - 1]?.trim() ?? ''
      const nombre = anterior && anterior.length <= 60 && !/[.!?:]$/.test(anterior) ? anterior : ''
      return { ...leerDirecciones(sola[1])[0], nombre }
    }
  }
  return null
}

const RESULTADO = (nombre) => new RegExp(`(?:^|[\\s;'"(])${nombre}\\s*[=:]?\\s*['"]?(pass|fail|softfail|neutral|none|temperror|permerror|bestguesspass|hardfail)(?![a-z])`, 'i')

export function leerAutenticacion(cabeceras) {
  const propias = cabeceras.get('authentication-results')?.[0] ?? cabeceras.get('arc-authentication-results')?.[0] ?? ''
  const leer = (nombre) => {
    const directo = cabeceras.get(nombre)?.[0]
    const valor = propias.match(RESULTADO(nombre))?.[1] ?? (directo ? directo.match(/(pass|softfail|fail|neutral|none)/i)?.[1] : null)
    return valor ? valor.toLowerCase().replace('hardfail', 'fail').replace('bestguesspass', 'pass') : null
  }
  const spf = leer('spf') ?? cabeceras.get('received-spf')?.[0]?.match(/^\s*(pass|softfail|fail|neutral|none)/i)?.[1]?.toLowerCase() ?? null
  const varias = [...propias.matchAll(/(?:^|[\s;])dkim\s*=\s*(pass|fail|none|neutral|temperror|permerror)/gi)].map((hallado) => hallado[1].toLowerCase())
  const dkim = varias.includes('pass') ? 'pass' : (varias[0] ?? leer('dkim'))
  const dmarc = leer('dmarc')
  const politica = propias.match(/dmarc\s*=\s*\w+\s*\([^)]*\bp\s*=\s*(\w+)/i)?.[1]?.toLowerCase() ?? null
  return { spf, dkim, dmarc, politica, hay: Boolean(spf || dkim || dmarc) }
}

function deCalendario(texto) {
  const plano = texto.replace(/\r?\n[ \t]/g, '')
  const campos = [...plano.matchAll(/^(SUMMARY|DESCRIPTION|LOCATION|URL)[^:\n]*:(.*)$/gim)].map((hallado) => hallado[2].trim())
  return campos.join('\n').replace(/\\n/gi, '\n').replace(/\\([,;\\])/g, '$1')
}

const NOMBRE_SUELTO = /(?:^|\n)[ \t]*(?:adjunto:?[ \t]*)?([^\n/\\:*?"<>|]{1,90}\.(?:apk|exe|scr|bat|cmd|com|pif|msi|hta|lnk|iso|img|vhd|jar|js|jse|vbs|vbe|wsf|ps1|reg|docm|xlsm|pptm|html?|shtml|svg|zip|rar|7z|one))[ \t]*(?=\n|$)/gi

const PAGINA_DEL_ORIGINAL = /(?:copiar al portapapeles|copy to clipboard|descargar (?:el )?original|download original)[^\n]*\n\s*(?=(?:delivered-to|return-path|received|from|mime-version|x-[\w-]+):)/i

function soloElOriginal(texto) {
  const hallado = texto.slice(0, 6000).match(PAGINA_DEL_ORIGINAL)
  return hallado ? texto.slice(hallado.index + hallado[0].length) : texto
}

export function leerPartes(entrada) {
  const binario = entrada instanceof Uint8Array
  const fuente = soloElOriginal((binario ? bytesALatin(entrada) : String(entrada ?? '')).replace(/^(?:\ufeff|\u00ef\u00bb\u00bf)/, ''))
  const { cabeceras, cuerpo } = separarCabeceras(fuente, { binario })
  const lectura = { partes: [], incompleto: false, binario }
  leerContenido(cabeceras, fuente.slice(cuerpo), lectura, 0)
  return { ...lectura, cabeceras, fuente }
}

export function leerCorreo(entrada) {
  const { cabeceras, partes, incompleto, binario, fuente } = leerPartes(entrada)
  return interpretarCorreo({ cabeceras, partes, incompleto, fuente: conAcentos(fuente, binario) })
}

const ABRE_HTML = /<(?:html|body|table|div|a)\b[^<>]*>/i
const CIERRA_HTML = /<\/(?:html|body|table|div|a)>/i

function traeHtml(texto) {
  const abre = texto.match(ABRE_HTML)
  return Boolean(abre) && CIERRA_HTML.test(texto.slice(abre.index + abre[0].length))
}

export function interpretarCorreo({ cabeceras, partes, incompleto = false, fuente = '' }) {
  const visibles = partes.filter((parte) => !parte.adjunta)
  const enHtml = visibles.filter((parte) => parte.tipo === 'text/html')
  const enTexto = visibles.filter((parte) => parte.tipo === 'text/plain' || (!parte.tipo.includes('/') && parte.tipo))
  const calendario = partes.filter((parte) => parte.tipo === 'text/calendar')
  let html = enHtml.map((parte) => parte.texto).join('\n')
  let texto = enTexto.map((parte) => parte.texto).join('\n').replace(/\r\n?/g, '\n')
  if (!html && traeHtml(texto)) html = texto
  if (!html && !texto.trim() && calendario.length) texto = deCalendario(calendario[0].texto)

  const cabecera = (nombre) => cabeceras.get(nombre)?.[0] ?? ''
  let de = leerDirecciones(cabecera('from'))
  let asunto = decodificarCabecera(cabecera('subject')).replace(/\s+/g, ' ').trim()
  const reenviado = html ? null : reenviadoEn(texto)
  let deducido = false
  if (!de.length && !html) {
    const hallado = reenviado?.de ?? remitenteArriba(texto)
    if (hallado) {
      de = [hallado]
      deducido = true
      asunto ||= reenviado?.asunto ?? ''
    }
  }

  const adjuntos = partes.filter((parte) => parte.adjunta || (!/^text\/|^multipart\//.test(parte.tipo) && !parte.cid))
  const nombrados = new Set(adjuntos.map((parte) => parte.nombre))
  const sueltos = []
  if (!adjuntos.length) {
    for (const hallado of fuente.matchAll(/(?:file)?name\*?=\s*(?:"([^"\n]{1,200})"|([^;\s"]{1,200}))/gi)) sueltos.push(hallado[1] ?? hallado[2])
    if (!html) for (const hallado of texto.matchAll(NOMBRE_SUELTO)) sueltos.push(hallado[1])
  }
  for (const nombre of sueltos) {
    const limpio = (/^[\w-]*'[^']*'/.test(nombre) ? deExtendido(nombre) : decodificarCabecera(nombre)).split(/[/\\]/).pop().trim()
    if (limpio.includes('.') && !nombrados.has(limpio)) {
      nombrados.add(limpio)
      adjuntos.push({ tipo: '', nombre: limpio, adjunta: true, cid: '', bytes: null, texto: '' })
    }
  }

  const fecha = cabecera('date') ? new Date(cabecera('date')) : null
  return {
    cabeceras,
    de,
    deducido,
    responderA: leerDirecciones(cabecera('reply-to'))[0] ?? null,
    retorno: leerDirecciones(cabecera('return-path')).find((direccion) => direccion.email) ?? null,
    para: leerDirecciones(cabecera('to')),
    asunto,
    fecha: fecha && !Number.isNaN(fecha.getTime()) ? fecha : null,
    autenticacion: leerAutenticacion(cabeceras),
    reenviado,
    html,
    texto,
    partes,
    adjuntos,
    imagenes: partes.filter((parte) => /^image\/(?:png|jpe?g|gif|webp|bmp)$/.test(parte.tipo)),
    soloCuerpo: !de.length,
    incompleto,
  }
}
