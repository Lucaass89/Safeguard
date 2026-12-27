import { deBase64 } from './correoMime.js'
import { decodificarEntidades } from './htmlCorreo.js'
import { inflar } from './inflar.js'
import { codigoDeMacros, leerOle, tieneMacros } from './ole.js'
import { direccionesEn, leerOrdenes, textosDelBinario } from './ordenes.js'
import { extensionDe, tipoPorExtension, tipoReal } from './tipoArchivo.js'
import { abrirDelZip } from './zip.js'

const SE_ABRE_SOLO = /(?<![\w])(?:auto_?(?:open|exec|close|exit|new)|document_?(?:open|close|new|beforeclose|contentcontrolonenter)|workbook_?(?:open|activate|beforeclose|deactivate)|worksheet_?(?:activate|change|calculate|selectionchange)|\w+_(?:painted|painting|layout|gotfocus|mousemove|mousehover|beforenavigate2|navigatecomplete2|resize|onconnecting|inkpicture_\w+))(?![\w])/i
const HABILITAR = /habilit\w{0,12} (?:el |la |las )?(?:contenido|edici[oó]n|macros)|(?:enable|activate) (?:the )?(?:content|editing|macros)|permitir (?:el )?contenido/i
const RIESGOSOS = new Set(['programa', 'orden', 'disco'])
const PESO_DEL_DOCUMENTO = 48_000_000

const MACROS = {
  malas: { id: 'arc_macros_malas', grupo: 'arc_macros', peso: 75, fuerza: 'fuerte', texto: 'Trae macros que se activan solas y ejecutan o bajan programas. Así entran muchos virus por correo.' },
  solas: { id: 'arc_macros_solas', grupo: 'arc_macros', peso: 32, fuerza: 'media', texto: 'Trae macros que se activan solas al abrirlo. No toques «Habilitar contenido» si no lo esperabas.' },
  comunes: { id: 'arc_macros', grupo: 'arc_macros', peso: 22, fuerza: 'media', texto: 'Trae macros, que son programas adentro del documento. No toques «Habilitar contenido» si no lo esperabas.' },
  viejas: { id: 'arc_macros_viejas', grupo: 'arc_macros', peso: 45, fuerza: 'fuerte', texto: 'Trae macros de un tipo viejo (Excel 4.0) que hoy casi solo se usan para meter virus.' },
}
const DDE = { id: 'arc_dde', grupo: 'arc_dde', peso: 65, fuerza: 'fuerte', texto: 'Al abrirlo intenta ejecutar una orden en tu computadora.' }
const PLANTILLA = { id: 'arc_plantilla', grupo: 'arc_plantilla', peso: 50, fuerza: 'fuerte', texto: 'Al abrirlo trae otra parte desde internet sin avisarte. Así se esconden los virus de los filtros.' }
const CON_CLAVE = { id: 'arc_doc_cifrado', grupo: 'arc_cifrado', peso: 20, fuerza: 'media', texto: 'Tiene contraseña para abrirse, así que no podemos mirar adentro. Los que mandan virus lo usan para que el antivirus no lo vea.' }
const PIDE_HABILITAR = { id: 'arc_pide_habilitar', grupo: 'arc_lee', peso: 35, fuerza: 'media', texto: 'El documento te pide que habilites el contenido. Es la forma de activar un virus escondido.' }

export function senalDeMacros(codigo, { viejas = false, alAbrir = false } = {}) {
  const ordenes = leerOrdenes(codigo)
  const graves = ordenes.filter((orden) => ['ejecuta', 'descarga', 'defensas', 'roba', 'bot'].includes(orden.id))
  const sola = alAbrir || SE_ABRE_SOLO.test(codigo)
  const senales = []
  if ((sola && graves.length) || graves.length >= 2) senales.push(MACROS.malas)
  else if (viejas) senales.push(MACROS.viejas)
  else if (sola) senales.push(MACROS.solas)
  else senales.push(MACROS.comunes)
  if (ordenes.some((orden) => orden.id === 'esconde')) {
    senales.push({ id: 'arc_macros_enredadas', grupo: 'arc_esconde', peso: 20, fuerza: 'media', texto: 'Las macros están escritas para esconder lo que hacen.' })
  }
  for (const orden of ordenes) {
    if (['defensas', 'roba', 'bot'].includes(orden.id)) senales.push({ id: `arc_orden_${orden.id}`, grupo: `arc_${orden.id}`, peso: orden.peso, fuerza: orden.fuerza, texto: orden.texto })
  }
  return senales
}

function empaquetado(bytes) {
  const cadenas = []
  let actual = []
  for (let i = 0; i < Math.min(bytes.length, 4000) && cadenas.length < 6; i += 1) {
    if (bytes[i] >= 32) actual.push(bytes[i])
    else {
      if (actual.length > 3) cadenas.push(new TextDecoder('windows-1252').decode(Uint8Array.from(actual)))
      actual = []
    }
  }
  return cadenas.find((cadena) => extensionDe(cadena)) ?? ''
}

function senalDeIncrustado(nombre, bytes) {
  const tipo = tipoPorExtension(nombre)
  const real = bytes ? tipoReal(bytes, nombre) : null
  const malo = [real, tipo].find((uno) => uno && (RIESGOSOS.has(uno.clase) || uno.id === 'html'))
  if (malo) {
    return { id: 'arc_incrustado', grupo: 'arc_adentro', peso: 65, fuerza: 'fuerte', texto: `Adentro del documento viene ${malo.nombre} listo para abrirse con un clic.` }
  }
  return null
}

function deOle10(bytes) {
  const nombre = empaquetado(bytes.subarray(4))
  return senalDeIncrustado(nombre, null)
}

const ECUACION = { id: 'arc_ecuacion', grupo: 'arc_adentro', peso: 60, fuerza: 'fuerte', texto: 'Usa el editor de ecuaciones viejo de Office, una falla conocida para meter virus con solo abrirlo.' }

function objetosAdentro(ole) {
  const senales = []
  for (const entrada of ole.entradas) {
    if (/\u0001Ole10Native$/i.test(entrada.nombre)) {
      const senal = deOle10(entrada.leer())
      if (senal) senales.push(senal)
    }
    if (/^Equation Native$/i.test(entrada.nombre)) senales.push(ECUACION)
  }
  return senales
}

function objetosDePresentacion(bytes) {
  const objetos = []
  let queda = PESO_DEL_DOCUMENTO
  for (let i = bytes.indexOf(0x11); i !== -1 && objetos.length < 20 && queda > 0; i = bytes.indexOf(0x11, i + 1)) {
    if (bytes[i + 1] !== 0x10 || bytes[i + 10] !== 0x78) continue
    const largo = bytes[i + 2] | (bytes[i + 3] << 8) | (bytes[i + 4] << 16)
    const { datos } = inflar(bytes.subarray(i + 10, i + 6 + largo), { limite: 8_000_000, zlib: true })
    queda -= datos.length + 250_000
    const ole = leerOle(datos)
    if (ole) objetos.push(ole)
  }
  return objetos
}

function hojasViejas(bytes) {
  let lugar = 0
  while (lugar + 4 < bytes.length) {
    const tipo = bytes[lugar] | (bytes[lugar + 1] << 8)
    const largo = bytes[lugar + 2] | (bytes[lugar + 3] << 8)
    if (tipo === 0x0085 && largo > 6 && bytes[lugar + 9] === 1) return true
    if (tipo === 0x000a) return false
    lugar += 4 + largo
  }
  return false
}

export function leerDocumentoOle(bytes) {
  const ole = leerOle(bytes)
  if (!ole) return { senales: [], texto: '', enlaces: [], ilegible: true }
  const senales = []
  const hay = (patron) => ole.entradas.find((entrada) => patron.test(entrada.ruta))
  if (hay(/^EncryptedPackage$/i)) return { senales: [CON_CLAVE], texto: '', enlaces: [], cifrado: true }
  const libro = hay(/^(?:Workbook|Book)$/i)
  const contenidoLibro = libro?.leer()
  if (contenidoLibro && cifradoBiff(contenidoLibro)) return { senales: [CON_CLAVE], texto: '', enlaces: [], cifrado: true }
  const documento = hay(/^WordDocument$/i)
  const contenidoDoc = documento?.leer()
  if (contenidoDoc && contenidoDoc[11] & 1) return { senales: [CON_CLAVE], texto: '', enlaces: [], cifrado: true }

  const viejas = Boolean(contenidoLibro && hojasViejas(contenidoLibro))
  if (tieneMacros(ole) || viejas) senales.push(...senalDeMacros(codigoDeMacros(ole), { viejas }))
  const presentacion = hay(/^PowerPoint Document$/i)
  if (presentacion && hay(/^Current User$/i)?.leer()[12] === 0xdf) return { senales: [CON_CLAVE], texto: '', enlaces: [], cifrado: true }
  for (const parte of [ole, ...(presentacion ? objetosDePresentacion(presentacion.leer()) : [])]) {
    if (parte !== ole && tieneMacros(parte)) senales.push(...senalDeMacros(codigoDeMacros(parte)))
    senales.push(...objetosAdentro(parte))
  }
  const textos = [contenidoDoc, contenidoLibro].filter(Boolean).map((parte) => textosDelBinario(parte, { minimo: 5 })).join('\n')
  if (/(?:^|[\s\u0013])ddeauto?(?:\s|$)/i.test(textos) || (/(?:^|\n)cmd(?:\.exe)?$/im.test(textos) && /\/c /i.test(textos))) senales.push(DDE)
  return { senales: sinRepetir(senales), texto: textos, enlaces: direccionesEn(textos), ilegible: ole.agotado }
}

function cifradoBiff(bytes) {
  let lugar = 0
  for (let vueltas = 0; vueltas < 40 && lugar + 4 < bytes.length; vueltas += 1) {
    const tipo = bytes[lugar] | (bytes[lugar + 1] << 8)
    if (tipo === 0x002f) return true
    lugar += 4 + (bytes[lugar + 2] | (bytes[lugar + 3] << 8))
  }
  return false
}

const deUtf8 = (bytes) => (bytes ? new TextDecoder('utf-8').decode(bytes) : '')
const sinEtiquetas = (xml) => decodificarEntidades(xml.replace(/<[^<>]+>/g, ''))

function separar(xml, abre, cierra) {
  const partes = xml.split(cierra)
  const cola = partes.pop()
  const adentro = []
  const afuera = []
  for (const parte of partes) {
    const desde = parte.search(abre)
    if (desde === -1) afuera.push(parte)
    else {
      afuera.push(parte.slice(0, desde))
      adentro.push(parte.slice(desde))
    }
  }
  return { adentro, afuera: [...afuera, cola].join('') }
}

const ordenesDeCampo = (xml) => separar(xml, /<w:instrText[ >]/, '</w:instrText>').adentro.map((orden) => decodificarEntidades(orden.slice(orden.indexOf('>') + 1))).join('')
const enRenglones = (partes, separador = '\n\n') => partes.map(sinEtiquetas).filter((linea) => linea.trim()).join(separador)

function textoDe(xml, id) {
  if (id === 'pptx') return enRenglones(separar(xml, /<a:p>/, '</a:p>').adentro)
  if (id === 'xlsx') return enRenglones(separar(xml, /<si>/, '</si>').adentro, '\n')
  return enRenglones(separar(xml, /<w:p[ >]/, '</w:p>').adentro.map((parrafo) => separar(parrafo, /<w:instrText/, '</w:instrText>').afuera.replace(/<w:(?:tab|br)[^<>]*\/>/g, ' ')))
}

function relaciones(xml) {
  return [...xml.matchAll(/<Relationship\b[^<>]*>/gi)].map((hallado) => {
    const leer = (nombre) => decodificarEntidades(hallado[0].match(new RegExp(`\\b${nombre}\\s*=\\s*"([^"]*)"`, 'i'))?.[1] ?? '')
    return { tipo: leer('Type').split('/').pop().toLowerCase(), destino: leer('Target'), externa: /external/i.test(leer('TargetMode')) }
  })
}

function partesDe(bytes, { entradas, incompleto }) {
  let queda = PESO_DEL_DOCUMENTO
  const partes = {
    ilegible: incompleto,
    buscar: (patron, cuantas = 80) => entradas.filter((entrada) => patron.test(entrada.nombre)).slice(0, cuantas),
    sacar(entrada, limite = 24_000_000) {
      const { datos = null, completo = false } = (queda > 0 && abrirDelZip(bytes, entrada, { limite: Math.min(limite, queda) })) || {}
      if (!completo) partes.ilegible = true
      queda -= datos?.length ?? 0
      return datos
    },
  }
  return partes
}

const PRINCIPAL = { docx: /^word\/document\d*\.xml$/i, xlsx: /^xl\/workbook\.(?:xml|bin)$/i, pptx: /^ppt\/presentation\.xml$/i }

export function leerDocumentoZip(bytes, zip, id) {
  const senales = []
  const enlaces = new Set()
  const partes = partesDe(bytes, zip)
  const { buscar, sacar } = partes
  if (!abrirDelZip(bytes, buscar(PRINCIPAL[id])[0], { limite: 200 })?.datos.length) partes.ilegible = true

  const proyecto = buscar(/(?:^|\/)vbaProject\.bin$/i)[0]
  const hojas = buscar(/(?:^|\/)macrosheets\//i)
  if (proyecto || hojas.length) {
    const ole = proyecto ? leerOle(sacar(proyecto)) : null
    senales.push(...senalDeMacros(codigoDeMacros(ole), { viejas: hojas.length > 0 }))
  }

  let texto = ''
  for (const entrada of buscar(id === 'docx' ? /^word\/document\d*\.xml$/i : id === 'pptx' ? /^ppt\/slides\/slide\d+\.xml$/i : /^xl\/sharedStrings\.xml$/i)) {
    const xml = deUtf8(sacar(entrada))
    texto += `${texto ? '\n\n' : ''}${textoDe(xml, id)}`
    const simples = [...xml.matchAll(/w:instr="([^"]*)"/g)].map((hallado) => decodificarEntidades(hallado[1])).join('\n')
    if (/(?:^|\s)dde(?:auto)?\s/i.test(`${ordenesDeCampo(xml)}\n${simples}`)) senales.push(DDE)
  }

  for (const entrada of buscar(/_rels\/[^/]+\.rels$/i)) {
    for (const relacion of relaciones(deUtf8(sacar(entrada, 4_000_000)))) {
      if (!relacion.externa) continue
      if (/ms-msdt:|mhtml:|x-usc:|search-ms:/i.test(relacion.destino)) {
        senales.push({ ...PLANTILLA, id: 'arc_falla_office', peso: 70, texto: 'Usa una falla conocida de Office para ejecutar algo con solo abrirlo.' })
      } else if (['attachedtemplate', 'oleobject', 'frame', 'subdocument', 'webextension'].includes(relacion.tipo) && /^(?:https?:)?[\\/]{2}/i.test(relacion.destino)) {
        senales.push(PLANTILLA)
      }
      if (relacion.tipo === 'hyperlink' && /^https?:/i.test(relacion.destino)) enlaces.add(relacion.destino)
    }
  }

  for (const entrada of buscar(/^xl\/externalLinks\/externalLink\d+\.(?:xml|bin)$/i)) {
    const xml = deUtf8(sacar(entrada, 4_000_000))
    if (/ddeService\s*=\s*"[^"]*(?:cmd|powershell|mshta|msexcel|wscript)/i.test(xml) || /c\0m\0d/i.test(xml)) senales.push(DDE)
  }

  for (const entrada of buscar(/(?:^|\/)(?:embeddings|activeX)\/[^/]+$/i)) {
    const contenido = sacar(entrada)
    if (!contenido) continue
    const ole = leerOle(contenido)
    if (!ole) {
      const senal = senalDeIncrustado(entrada.nombre, contenido)
      if (senal) senales.push(senal)
      continue
    }
    senales.push(...objetosAdentro(ole))
  }

  if (HABILITAR.test(texto.slice(0, 6000))) senales.push(PIDE_HABILITAR)
  for (const direccion of direccionesEn(texto, 15)) enlaces.add(direccion)
  return { senales: sinRepetir(senales), texto, enlaces: [...enlaces].slice(0, 25), ilegible: partes.ilegible }
}

const MACRO_LIBRE = /^(?:Basic\/(?:.+\/)?(?!(?:script|dialog)-l[bc]\.)[^/]+\.(?:xml|xba)|Scripts\/.+\.(?:py|js|bsh|java|class|jar))$/i
const AL_ABRIR_LIBRE = /<script:event-listener\b[^<>]*\bscript:event-name\s*=\s*"(?:dom:(?:load|focus(?:in)?)|office:(?:load-finished|new|start-app))"/i
const DE_AFUERA_LIBRE = /<draw:(?:floating-frame|object(?:-ole)?|plugin|applet)\b[^<>]*\bxlink:href\s*=\s*"(?:(?:https?|file):)?(?:\/\/|\\\\)[^/"\\]/i

export function leerDocumentoLibre(bytes, zip) {
  const senales = []
  const partes = partesDe(bytes, zip)
  const { buscar, sacar } = partes
  if (buscar(/^META-INF\/manifest\.xml$/i).some((entrada) => /<manifest:encryption-data\b/i.test(deUtf8(sacar(entrada))))) return { senales: [CON_CLAVE], texto: '', enlaces: [], cifrado: true }
  const contenido = deUtf8(sacar(buscar(/^content\.xml$/i)[0]))
  const macros = buscar(MACRO_LIBRE)
  if (macros.length) senales.push(...senalDeMacros(macros.map((entrada) => sinEtiquetas(deUtf8(sacar(entrada)))).join('\n'), { alAbrir: AL_ABRIR_LIBRE.test(contenido) }))
  if (DE_AFUERA_LIBRE.test(contenido)) senales.push(PLANTILLA)
  for (const entrada of buscar(/^Object \d+$/i)) {
    const ole = leerOle(sacar(entrada))
    if (ole) senales.push(...objetosAdentro(ole))
  }
  const texto = enRenglones(separar(contenido, /<text:(?:p|h)[ >]/, /<\/text:(?:p|h)>/).adentro.map((parrafo) => parrafo.replace(/<text:(?:s|tab|line-break)\b[^<>]*\/>/g, ' ')))
  if (HABILITAR.test(texto.slice(0, 6000))) senales.push(PIDE_HABILITAR)
  return { senales: sinRepetir(senales), texto, enlaces: [...new Set([...enlacesDe(contenido, 'xlink:href'), ...direccionesEn(texto, 15)])].slice(0, 25), ilegible: partes.ilegible }
}

function enlacesDe(xml, atributo) {
  return [...xml.matchAll(new RegExp(`\\b${atributo}\\s*=\\s*"(https?:[^"<>]+)"`, 'gi'))].map((hallado) => decodificarEntidades(hallado[1]))
}

export function leerLibro(bytes, zip) {
  const partes = partesDe(bytes, zip)
  const programa = zip.entradas.find((entrada) => !/\.js$/i.test(entrada.nombre) && RIESGOSOS.has(tipoPorExtension(entrada.nombre)?.clase))
  const enlaces = partes.buscar(/\.x?html?$/i, 400).flatMap((entrada) => enlacesDe(deUtf8(partes.sacar(entrada)), 'href'))
  return { senales: programa ? [senalDeIncrustado(programa.nombre, null)] : [], texto: '', enlaces: [...new Set(enlaces)].slice(0, 25), ilegible: partes.ilegible }
}

export function sinRepetir(senales) {
  const vistas = new Map()
  for (const senal of senales) if (!vistas.has(senal.id)) vistas.set(senal.id, senal)
  return [...vistas.values()]
}

function objetosDelRtf(plano) {
  let fin = 0
  return [...plano.matchAll(/\\objdata\b/gi)].flatMap(({ index }) => {
    if (index < fin) return []
    const cierre = plano.indexOf('}', index)
    fin = cierre === -1 ? plano.length : cierre
    return [plano.slice(index + 8, fin).replace(/\\[a-z]+-?\d* ?|[{}\s]/gi, '')]
  })
}

export function leerRtf(bytes) {
  const crudo = new TextDecoder('windows-1252').decode(bytes.subarray(0, 12_000_000))
  const senales = []
  const plano = crudo.replace(/\{\\\*?\\?(?:bin|\*)[^{}]{0,40}\}/g, '')
  const datos = objetosDelRtf(plano)
  for (const hexa of datos) {
    const limpio = hexa.replace(/[^0-9a-f]/gi, '').toLowerCase()
    if (/0002ce02|4571756174696f6e2e33/.test(limpio)) senales.push(ECUACION)
    if (/5061636b616765/.test(limpio)) {
      const inicio = limpio.indexOf('5061636b616765') + 16
      const senal = senalDeIncrustado(empaquetado(deHexa(limpio.slice(inicio, inicio + 6000))), null)
      if (senal) senales.push(senal)
    }
  }
  if (/(?<!\\)\\objupdate/i.test(crudo) && datos.length) senales.push({ id: 'arc_rtf_solo', grupo: 'arc_plantilla', peso: 35, fuerza: 'media', texto: 'Trae un objeto que se activa solo al abrir el documento.' })
  if (/\{\\\*\\template\s+(?:https?:|\\\\\\\\)/i.test(crudo)) senales.push(PLANTILLA)
  if (/\\fldinst[^}]{0,200}\bdde(?:auto)?\b/i.test(crudo)) senales.push(DDE)
  const enlaces = [...crudo.matchAll(/HYPERLINK\s+"(https?:[^"]+)"/gi)].map((hallado) => hallado[1])
  const texto = crudo.length < 400_000 ? textoDeRtf(crudo) : ''
  if (HABILITAR.test(texto)) senales.push(PIDE_HABILITAR)
  return { senales: sinRepetir(senales), texto, enlaces: [...new Set(enlaces)].slice(0, 25) }
}

function deHexa(texto) {
  const bytes = new Uint8Array(Math.floor(texto.length / 2))
  for (let i = 0; i < bytes.length; i += 1) bytes[i] = Number.parseInt(texto.slice(i * 2, i * 2 + 2), 16)
  return bytes
}

function textoDeRtf(crudo) {
  let texto = crudo
  for (let i = 0; i < 8; i += 1) {
    const antes = texto
    texto = texto.replace(/\{\\(?:\*|fonttbl|colortbl|stylesheet|info|pict|object|themedata|listtable|rsidtbl|generator)[^{}]*\}/g, '')
    if (antes === texto) break
  }
  return texto
    .replace(/\\'([0-9a-f]{2})/gi, (_, hexa) => new TextDecoder('windows-1252').decode(Uint8Array.of(Number.parseInt(hexa, 16))))
    .replace(/\\u(-?\d+)\??/g, (_, codigo) => String.fromCharCode((Number(codigo) + 65_536) % 65_536))
    .replace(/\\(?:par|line)(?![a-z]) ?/g, '\n')
    .replace(/\\[a-z]+-?\d* ?|[{}]/gi, '')
    .trim()
}

const EN_ONENOTE = [0xe7, 0x16, 0xe3, 0xbd, 0x65, 0x26, 0x11, 0x45, 0xa4, 0xc4, 0x8d, 0x4d, 0x0b, 0x7a, 0x9e, 0xac]

export function leerOneNote(bytes) {
  const senales = []
  let textos = 0
  let vistos = 0
  for (let i = bytes.indexOf(EN_ONENOTE[0]); i !== -1 && !senales.length && textos < 60 && vistos < 1000; i = bytes.indexOf(EN_ONENOTE[0], i + 1)) {
    if (!EN_ONENOTE.every((byte, indice) => bytes[i + indice] === byte)) continue
    vistos += 1
    const contenido = bytes.subarray(i + 36, i + 36 + 400_000)
    const real = tipoReal(contenido)
    if (['texto', 'pagina'].includes(real.clase)) textos += 1
    const ordenes = real.clase === 'texto' || real.clase === 'pagina' ? leerOrdenes(new TextDecoder('utf-8').decode(contenido.subarray(0, 60_000))) : []
    if (RIESGOSOS.has(real.clase) || real.id === 'html' || ordenes.length) {
      senales.push({ id: 'arc_incrustado', grupo: 'arc_adentro', peso: 65, fuerza: 'fuerte', texto: 'Adentro de la nota viene un programa u orden listo para abrirse con un clic.' })
    }
  }
  if (!senales.length) senales.push({ id: 'arc_onenote', grupo: 'archivo', peso: 25, fuerza: 'media', texto: 'Es una nota de OneNote. Casi nadie las manda como archivo, y se usan para esconder virus.' })
  return { senales: sinRepetir(senales), texto: '', enlaces: direccionesEn(textosDelBinario(bytes.subarray(0, 2_000_000)), 10) }
}

function entre(texto, abre, cierra, lugar) {
  const inicio = texto.indexOf(abre, lugar)
  const fin = texto.indexOf(cierra, inicio)
  return inicio === -1 || fin === -1 ? '' : texto.slice(inicio + abre.length, fin)
}

export function leerXmlDeOffice(texto) {
  const senales = []
  const incrustado = /<w:binData[^<>]*w:name="editdata\.mso"|<pkg:part[^<>]*vbaProject\.bin/i.test(texto)
  const desde = texto.search(/vbaProject\.bin"[\s\S]{0,400}?<pkg:binaryData>/i)
  const proyecto = desde === -1 ? '' : entre(texto, '<pkg:binaryData>', '</pkg:binaryData>', desde)
  if (incrustado) senales.push(...senalDeMacros(proyecto ? codigoDeMacros(leerOle(deBase64(proyecto))) : ''))
  const simples = [...texto.matchAll(/w:instr="([^"]*)"/g)].map((hallado) => decodificarEntidades(hallado[1])).join('\n')
  const formulas = [...texto.matchAll(/ss:formula="([^"]*)"/gi)].map((hallado) => hallado[1])
  const ejecuta = (formula) => formula.slice(formula.search(/cmd|powershell|mshta|$/i)).includes('|')
  if (/(?:^|\s)dde(?:auto)?\s/i.test(`${ordenesDeCampo(texto)}\n${simples}`) || formulas.some(ejecuta)) senales.push(DDE)
  return { senales: sinRepetir(senales), texto: '', enlaces: [] }
}
