import { leerZip } from './zip.js'

const TIPOS = {
  exe: ['un programa de Windows', 'programa'],
  dll: ['una pieza de un programa de Windows', 'programa'],
  elf: ['un programa de Linux o Android', 'programa'],
  macho: ['un programa de Mac', 'programa'],
  apk: ['una app de Android', 'programa'],
  jar: ['un programa de Java', 'programa'],
  ipa: ['una app de iPhone', 'programa'],
  msi: ['un instalador de Windows', 'programa'],
  msix: ['un instalador de Windows', 'programa'],
  crx: ['una extensión de Chrome', 'programa'],
  dmg: ['un disco con programas de Mac', 'disco'],
  iso: ['una imagen de disco', 'disco'],
  vhd: ['un disco virtual', 'disco'],
  lnk: ['un acceso directo de Windows', 'orden'],
  chm: ['una ayuda de Windows', 'orden'],
  script: ['un archivo de órdenes', 'orden'],
  url: ['un acceso directo a un sitio', 'orden'],
  reg: ['un cambio en la configuración de Windows', 'orden'],
  rdp: ['una conexión a otra computadora', 'orden'],
  mobileconfig: ['un perfil de configuración de iPhone o Mac', 'orden'],
  consulta: ['un archivo que trae datos de internet a Excel', 'orden'],
  html: ['una página web', 'pagina'],
  svg: ['una imagen SVG', 'pagina'],
  mht: ['una página web guardada', 'pagina'],
  docx: ['un documento de Word', 'documento'],
  xlsx: ['una planilla de Excel', 'documento'],
  pptx: ['una presentación de PowerPoint', 'documento'],
  ole: ['un documento de Office', 'documento'],
  doc: ['un documento de Word', 'documento'],
  xls: ['una planilla de Excel', 'documento'],
  ppt: ['una presentación de PowerPoint', 'documento'],
  msg: ['un correo de Outlook', 'correo'],
  eml: ['un correo', 'correo'],
  rtf: ['un documento de texto con formato', 'documento'],
  odt: ['un documento de LibreOffice', 'documento'],
  epub: ['un libro digital', 'documento'],
  onenote: ['una nota de OneNote', 'documento'],
  pdf: ['un PDF', 'pdf'],
  zip: ['un archivo comprimido', 'comprimido'],
  rar: ['un archivo comprimido', 'comprimido'],
  sietez: ['un archivo comprimido', 'comprimido'],
  cab: ['un archivo comprimido de Windows', 'comprimido'],
  gz: ['un archivo comprimido', 'comprimido'],
  ace: ['un archivo comprimido', 'comprimido'],
  png: ['una imagen', 'imagen'],
  jpg: ['una imagen', 'imagen'],
  gif: ['una imagen', 'imagen'],
  webp: ['una imagen', 'imagen'],
  bmp: ['una imagen', 'imagen'],
  heic: ['una foto de iPhone', 'imagen'],
  tiff: ['una imagen', 'imagen'],
  ico: ['un ícono', 'imagen'],
  audio: ['un audio', 'medio'],
  video: ['un video', 'medio'],
  ics: ['una invitación de calendario', 'texto'],
  vcf: ['un contacto', 'texto'],
  csv: ['una planilla en texto', 'texto'],
  texto: ['un texto', 'texto'],
  vacio: ['un archivo vacío', 'otro'],
  otro: ['un archivo que no reconocemos', 'otro'],
}

export function tipoPorId(id) {
  const [nombre, clase] = TIPOS[id] ?? TIPOS.otro
  return { id: id in TIPOS ? id : 'otro', nombre, clase }
}

const EXTENSIONES = {
  exe: 'exe com scr pif cpl sys drv ocx xll',
  dll: 'dll',
  apk: 'apk xapk apks apkm aab',
  jar: 'jar jnlp class',
  ipa: 'ipa',
  msi: 'msi msp mst',
  msix: 'msix appx msixbundle appxbundle appinstaller',
  crx: 'crx xpi',
  dmg: 'dmg pkg',
  iso: 'iso img udf',
  vhd: 'vhd vhdx vmdk',
  lnk: 'lnk',
  chm: 'chm hlp',
  script: 'bat cmd ps1 psm1 psd1 ps1xml vbs vbe js jse mjs wsf wsh wsc sct hta sh bash command py pyw rb ahk au3 gadget application inf',
  url: 'url website webloc desktop scf library-ms search-ms settingcontent-ms theme themepack',
  reg: 'reg',
  rdp: 'rdp rdpw ica',
  mobileconfig: 'mobileconfig',
  consulta: 'iqy slk oqy dqy odc',
  html: 'html htm xhtml shtml xht',
  svg: 'svg svgz',
  mht: 'mht mhtml',
  docx: 'docx docm dotx dotm',
  xlsx: 'xlsx xlsm xltx xltm xlsb xlam',
  pptx: 'pptx pptm potx potm ppsx ppsm ppam sldm',
  doc: 'doc dot',
  xls: 'xls xlt xla',
  ppt: 'ppt pps pot',
  msg: 'msg',
  eml: 'eml',
  rtf: 'rtf',
  odt: 'odt ods odp odg',
  epub: 'epub',
  onenote: 'one onepkg',
  pdf: 'pdf',
  zip: 'zip zipx',
  rar: 'rar r00',
  sietez: '7z',
  cab: 'cab',
  gz: 'gz tgz tar bz2 xz zst lz z',
  ace: 'ace arj lzh lha',
  png: 'png',
  jpg: 'jpg jpeg jfif jpe',
  gif: 'gif',
  webp: 'webp avif',
  bmp: 'bmp',
  heic: 'heic heif',
  tiff: 'tif tiff',
  ico: 'ico',
  audio: 'mp3 m4a wav ogg opus aac flac amr',
  video: 'mp4 mov avi mkv webm 3gp m4v',
  ics: 'ics',
  vcf: 'vcf',
  csv: 'csv tsv',
  texto: 'txt log md json xml',
}
const POR_EXTENSION = new Map(Object.entries(EXTENSIONES).flatMap(([tipo, lista]) => lista.split(' ').map((extension) => [extension, tipo])))

export function extensionDe(nombre) {
  const limpio = String(nombre ?? '').split(/[/\\]/).pop().trim().replace(/(?<![.\s])[.\s]+$/, '')
  const hallada = limpio.match(/\.([a-z0-9][a-z0-9-]{0,17})$/i)?.[1] ?? ''
  return hallada.toLowerCase()
}

export function tipoPorExtension(nombre) {
  const tipo = POR_EXTENSION.get(extensionDe(nombre))
  return tipo ? tipoPorId(tipo) : null
}

const empieza = (bytes, firma, lugar = 0) => firma.every((byte, indice) => bytes[lugar + indice] === byte)
const letras = (texto) => [...texto].map((letra) => letra.charCodeAt(0))
const LETRAS_OLE = [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]
const ONENOTE = [0xe4, 0x52, 0x5c, 0x7b, 0x8c, 0xd8, 0xa7, 0x4d]

const FIRMAS = [
  ['elf', [0x7f, 0x45, 0x4c, 0x46]],
  ['macho', [0xcf, 0xfa, 0xed, 0xfe]],
  ['macho', [0xce, 0xfa, 0xed, 0xfe]],
  ['macho', [0xfe, 0xed, 0xfa, 0xcf]],
  ['macho', [0xfe, 0xed, 0xfa, 0xce]],
  ['lnk', [0x4c, 0, 0, 0, 0x01, 0x14, 0x02, 0]],
  ['ole', LETRAS_OLE],
  ['onenote', ONENOTE],
  ['chm', letras('ITSF')],
  ['cab', letras('MSCF')],
  ['rar', letras('Rar!')],
  ['sietez', [0x37, 0x7a, 0xbc, 0xaf, 0x27, 0x1c]],
  ['gz', [0x1f, 0x8b]],
  ['gz', [0xfd, 0x37, 0x7a, 0x58, 0x5a]],
  ['gz', letras('BZh')],
  ['crx', letras('Cr24')],
  ['vhd', letras('conectix')],
  ['vhd', letras('vhdxfile')],
  ['png', [0x89, 0x50, 0x4e, 0x47]],
  ['jpg', [0xff, 0xd8, 0xff]],
  ['gif', letras('GIF8')],
  ['bmp', letras('BM')],
  ['tiff', [0x49, 0x49, 0x2a, 0]],
  ['tiff', [0x4d, 0x4d, 0, 0x2a]],
  ['ico', [0, 0, 1, 0]],
  ['audio', letras('ID3')],
  ['audio', letras('OggS')],
  ['audio', letras('fLaC')],
  ['audio', letras('#!AMR')],
  ['video', [0x1a, 0x45, 0xdf, 0xa3]],
  ['rtf', letras('{\\rt')],
]

function tipoDelZip(bytes) {
  const { entradas } = leerZip(bytes)
  const nombres = entradas.map((entrada) => entrada.nombre)
  const hay = (patron) => nombres.some((nombre) => patron.test(nombre))
  if (hay(/^AndroidManifest\.xml$/)) return 'apk'
  if (hay(/^(?:base|[\w.]+)\.apk$/i) && hay(/^(?:manifest\.json|toc\.pb|info\.json)$/i)) return 'apk'
  if (hay(/^\[Content_Types\]\.xml$/i)) {
    if (hay(/^word\//i)) return 'docx'
    if (hay(/^xl\//i)) return 'xlsx'
    if (hay(/^ppt\//i)) return 'pptx'
    if (hay(/^AppxManifest\.xml$/i)) return 'msix'
  }
  if (hay(/^AppxManifest\.xml$/i) || hay(/^AppxMetadata\//i)) return 'msix'
  if (hay(/^Payload\/[^/]+\.app\//)) return 'ipa'
  if (hay(/^META-INF\/MANIFEST\.MF$/i) && hay(/\.class$/i)) return 'jar'
  const conTipo = hay(/^mimetype$/)
  if ((conTipo || hay(/^META-INF\/container\.xml$/i)) && hay(/^OEBPS\/|\.opf$/i)) return 'epub'
  if (hay(/^content\.xml$/i) && (conTipo || hay(/^META-INF\/manifest\.xml$/i))) return 'odt'
  return 'zip'
}

const CABECERA = /^(from|to|cc|sender|reply-to|subject|date|received|received-spf|return-path|delivered-to|message-id|mime-version|content-type|authentication-results|dkim-signature|in-reply-to|references|(?:arc|x|list|thread)-[\w-]+):/
const PROPIAS_DE_CORREO = ['from', 'received', 'return-path', 'delivered-to', 'mime-version', 'message-id']
const DE_ALGUIEN = ['from', 'to', 'received', 'return-path', 'delivered-to']

function correoOPagina(claro, porNombre) {
  const lineas = claro.replace(/^from [^\n]*\n/, '').split(/\r?\n/)
  if (!/^[\w-]+:/.test(lineas[0])) return null
  const fin = lineas.findIndex((linea) => !linea.trim())
  const cabeceras = new Set((fin < 0 ? lineas : lineas.slice(0, fin)).map((linea) => linea.match(CABECERA)?.[1]).filter(Boolean))
  if (cabeceras.size < 2 || !PROPIAS_DE_CORREO.some((nombre) => cabeceras.has(nombre))) return null
  const guardada = /^(?:from: ["<]saved by|snapshot-content-location)/m.test(claro) || !DE_ALGUIEN.some((nombre) => cabeceras.has(nombre))
  return porNombre === 'mht' || (guardada && /^content-type:\s*multipart\/related/m.test(claro)) ? 'mht' : 'eml'
}

const DE_PAGINA = /<(?:!doctype html|(?:html|head|body|script|iframe|form|meta|table|div|a)[\s>/])/
const XML_DE_PAGINA = /<html[\s>]|<!doctype html|\sxmlns\s*=\s*["']http:\/\/www\.w3\.org\/1999\/xhtml|<\?xml-stylesheet[^>]*\shref\s*=\s*["'](?:#|data:)/
const PREFIJO_DE_PAGINA = /\sxmlns:([\w.-]+)\s*=\s*["']http:\/\/www\.w3\.org\/1999\/xhtml["']/
const ES_PARTE_DE_PAGINA = /^(?:html|head|body|script|iframe|form|meta|a|embed|object)[\s>/]/

function conPrefijoDePagina(claro) {
  const prefijo = claro.match(PREFIJO_DE_PAGINA)?.[1]
  return Boolean(prefijo) && claro.split(`<${prefijo}:`).slice(1).some((parte) => ES_PARTE_DE_PAGINA.test(parte))
}

const parecePagina = (claro) => (claro.startsWith('<?xml') ? XML_DE_PAGINA.test(claro) || conPrefijoDePagina(claro) : DE_PAGINA.test(claro))

function tipoDelTexto(bytes, extension) {
  const inicio = bytes.subarray(0, 6000)
  const ancho = (bytes[0] === 0xff && bytes[1] === 0xfe) || (bytes[0] === 0xfe && bytes[1] === 0xff)
  const cuantos = (patron) => (ancho ? 0 : inicio.filter(patron).length)
  if (cuantos((byte) => byte === 0) > inicio.length / 100) return null
  const texto = new TextDecoder(ancho ? (bytes[0] === 0xff ? 'utf-16le' : 'utf-16be') : 'utf-8').decode(inicio).replace(/^\ufeff/, '')
  const claro = texto.trimStart().toLowerCase()
  if (/^(?:<\?xml[^>]*>\s*)?(?:<!--[\s\S]*?-->\s*)*(?:<!doctype svg[^>]*>\s*)?<svg[\s>]/.test(claro)) return 'svg'
  if (/^\[internetshortcut\]/.test(claro) || (/^\[desktop entry\]/.test(claro) && /\nexec\s*=/.test(claro))) return 'url'
  if (/^(?:windows registry editor|regedit4)/.test(claro)) return 'reg'
  if (/payloadcontent/.test(claro) && /<plist/.test(claro)) return 'mobileconfig'
  if (/(?:^|\n)full address:s:/.test(claro)) return 'rdp'
  if (/^begin:vcalendar/.test(claro)) return 'ics'
  if (/^begin:vcard/.test(claro)) return 'vcf'
  if (/^(?:web\s*\n1\s*\n|id;p)/.test(claro)) return 'consulta'
  if (/^#!\s*\/\S+/.test(claro) || /^<(?:job|package|\?xml[^>]*\?>\s*<(?:job|package|scriptlet|component))/.test(claro) || /<hta:application/.test(claro)) return 'script'
  const porNombre = POR_EXTENSION.get(extension)
  const correo = correoOPagina(claro, porNombre)
  if (correo) return correo
  if (parecePagina(claro.slice(0, 3000))) return 'html'
  if (porNombre && ['script', 'url', 'reg', 'rdp', 'consulta', 'html', 'svg', 'csv', 'ics', 'vcf', 'mht', 'mobileconfig'].includes(porNombre)) return porNombre
  return cuantos((byte) => byte < 9 || (byte > 13 && byte < 32 && byte !== 27)) > inicio.length / 50 ? null : 'texto'
}

export function idTipoReal(bytes, nombre = '') {
  if (!bytes?.length) return 'vacio'
  const extension = extensionDe(nombre)
  if (empieza(bytes, [0x4d, 0x5a]) && bytes.length > 128) {
    const cabecera = bytes[0x3c] | (bytes[0x3d] << 8) | (bytes[0x3e] << 16)
    if (empieza(bytes, [0x50, 0x45, 0, 0], cabecera)) return bytes[cabecera + 23] & 0x20 ? 'dll' : 'exe'
    if (bytes[0x18] >= 0x40 || extension === 'exe') return 'exe'
  }
  if (empieza(bytes, [0xca, 0xfe, 0xba, 0xbe])) return bytes[7] > 30 ? 'jar' : 'macho'
  for (const [tipo, firma] of FIRMAS) if (empieza(bytes, firma)) return tipo === 'ole' ? tipoOle(bytes, extension) : tipo
  if (empieza(bytes, letras('RIFF'))) {
    if (empieza(bytes, letras('WEBP'), 8)) return 'webp'
    return empieza(bytes, letras('AVI '), 8) ? 'video' : 'audio'
  }
  if (empieza(bytes, letras('ftyp'), 4)) {
    const variante = String.fromCharCode(...bytes.subarray(8, 12))
    if (/^(?:heic|heix|mif1|hevc|heim)/.test(variante)) return 'heic'
    if (/^avi[fs]/.test(variante)) return 'webp'
    return variante.startsWith('M4A') ? 'audio' : 'video'
  }
  if (bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0 && ['mp3', 'aac'].includes(extension)) return 'audio'
  if (empieza(bytes, letras('**ACE**'), 7) || empieza(bytes, [0x60, 0xea])) return 'ace'
  if (bytes.length > 0x8006 && empieza(bytes, letras('CD001'), 0x8001)) return 'iso'
  if (bytes.length > 0x8006 && empieza(bytes, letras('BEA01'), 0x8001)) return 'iso'
  if (bytes.length > 512 && empieza(bytes, letras('koly'), bytes.length - 512)) return 'dmg'
  if (bytes.length > 512 && empieza(bytes, letras('conectix'), bytes.length - 512)) return 'vhd'
  if (bytes.length > 262 && empieza(bytes, letras('ustar'), 257)) return 'gz'
  if (empieza(bytes, [0x50, 0x4b, 3, 4]) || empieza(bytes, [0x50, 0x4b, 5, 6])) return tipoDelZip(bytes)
  if (new TextDecoder('windows-1252').decode(bytes.subarray(0, 1024)).includes('%PDF-')) return 'pdf'
  return tipoDelTexto(bytes, extension) ?? 'otro'
}

function tipoOle(bytes, extension) {
  const porNombre = POR_EXTENSION.get(extension)
  if (['doc', 'xls', 'ppt', 'msi', 'msg'].includes(porNombre)) return porNombre
  const muestra = bytes.subarray(0, Math.min(bytes.length, 400_000))
  const buscar = (texto) => {
    const patron = [...texto].flatMap((letra) => [letra.charCodeAt(0), 0])
    for (let i = muestra.indexOf(patron[0]); i !== -1 && i < muestra.length - patron.length; i = muestra.indexOf(patron[0], i + 1)) {
      if (empieza(muestra, patron, i)) return true
    }
    return false
  }
  if (buscar('WordDocument')) return 'doc'
  if (buscar('Workbook')) return 'xls'
  if (buscar('PowerPoint Document')) return 'ppt'
  if (buscar('__nameid_version')) return 'msg'
  return 'ole'
}

export function tipoReal(bytes, nombre = '') {
  return tipoPorId(idTipoReal(bytes, nombre))
}

const PARIENTES = [
  ['docx', 'doc', 'rtf', 'ole', 'html', 'texto', 'mht', 'odt'],
  ['xlsx', 'xls', 'ole', 'html', 'csv', 'texto', 'consulta', 'odt', 'mht'],
  ['pptx', 'ppt', 'ole', 'odt'],
  ['png', 'jpg', 'gif', 'webp', 'bmp', 'heic', 'tiff', 'ico'],
  ['zip', 'rar', 'sietez', 'gz', 'cab', 'ace'],
  ['audio', 'video'],
  ['exe', 'dll', 'msi', 'msix', 'cab'],
  ['iso', 'vhd', 'dmg'],
  ['texto', 'csv', 'ics', 'vcf', 'eml', 'html', 'svg', 'mht'],
  ['script', 'texto', 'html'],
  ['msi', 'ole'],
  ['ipa', 'zip'],
  ['jar', 'zip'],
  ['jar', 'texto'],
  ['epub', 'zip'],
  ['url', 'texto'],
  ['reg', 'texto'],
  ['rdp', 'texto'],
  ['apk', 'zip'],
  ['crx', 'zip'],
]

export function noCoincide(esperado, real) {
  if (!esperado || !real || esperado.id === real.id || real.id === 'vacio' || esperado.id === 'otro' || real.id === 'otro') return false
  return !PARIENTES.some((grupo) => grupo.includes(esperado.id) && grupo.includes(real.id))
}

const INOFENSIVA = /\.(pdf|jpe?g|png|gif|webp|heic|docx?|xlsx?|pptx?|txt|mp3|mp4|mov|avi|csv|odt|zip|html?|opus|ogg|wav|m4a)[\s_.·-]*\.[a-z0-9-]{2,17}$/i
const SE_EJECUTAN = new Set(['programa', 'orden', 'disco'])

export function trucosDelNombre(nombre) {
  const texto = String(nombre ?? '')
  const tipo = tipoPorExtension(texto)
  const riesgosa = Boolean(tipo && (SE_EJECUTAN.has(tipo.clase) || tipo.id === 'html' || tipo.id === 'svg'))
  return {
    alReves: /[\u202a-\u202e\u2066-\u2069]/.test(texto),
    dobleExtension: riesgosa && INOFENSIVA.test(texto.trim()),
    espacios: riesgosa && /(?<!\s)\s{6,}\.[a-z0-9]+$/i.test(texto),
  }
}

export function nombreLegible(nombre) {
  return String(nombre ?? '')
    .replace(/\p{Default_Ignorable_Code_Point}|\p{Cc}/gu, '')
    .replace(/\s{3,}/g, ' … ')
    .trim()
    .slice(0, 120)
}
