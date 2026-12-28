import { deBase64, leerPartes } from './correoMime.js'
import { sinCorridas, tablaDe } from './corridas.js'
import { delEditorViejo, ecuacionConTrampa } from './ecuaciones.js'
import { destinosDeAtributos, destinosDeCampos, destinosDeFormulas, deXml, direccionesDelXml, esWeb, relaciones, sinPrefijos } from './enlacesOffice.js'
import { decodificarEntidades, direccionCompleta, leerHtml } from './htmlCorreo.js'
import { inflar } from './inflar.js'
import { codigoDeMacros, leerOle, tieneMacros } from './ole.js'
import { direccionesEn, ENLACES_MAXIMOS, leerOrdenes, LETRAS_DE_WINDOWS, sumarDirecciones, textosDelBinario } from './ordenes.js'
import { extensionDe, tipoPorExtension, tipoReal } from './tipoArchivo.js'
import { abrirDelZip, lector } from './zip.js'

const SE_ABRE_SOLO = /(?<![\w])(?:auto_?(?:open|exec|close|exit|new)|document_?(?:open|close|new|beforeclose|contentcontrolonenter)|workbook_?(?:open|activate|beforeclose|deactivate)|worksheet_?(?:activate|change|calculate|selectionchange)|\w+_(?:painted|painting|layout|gotfocus|mousemove|mousehover|beforenavigate2|navigatecomplete2|resize|onconnecting|inkpicture_\w+))(?![\w])/i
const HABILITAR = /habilit\w{0,12} (?:el |la |las )?(?:contenido|edici[oó]n|macros)|(?:enable|activate) (?:the )?(?:content|editing|macros)|permitir (?:el )?contenido/i
const RIESGOSOS = new Set(['programa', 'orden', 'disco'])
const PESO_DEL_DOCUMENTO = 64_000_000
const LIMITE_PARTES = 3000
const juntarEnlaces = (...listas) => [...listas.reduce(sumarDirecciones, new Set())]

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

function archivoDeOle10(bytes) {
  const leer = lector(bytes)
  let lugar = 6
  const cadena = () => {
    const fin = bytes.indexOf(0, lugar)
    const texto = fin === -1 ? '' : new TextDecoder('windows-1252').decode(bytes.subarray(lugar, fin))
    lugar = fin === -1 ? bytes.length : fin + 1
    return texto
  }
  const [etiqueta, ruta] = [cadena(), cadena()]
  lugar += 8 + leer.u32(lugar + 4)
  const datos = bytes.subarray(lugar + 4, lugar + 4 + leer.u32(lugar))
  return datos.length && datos.length === leer.u32(lugar) ? { nombre: ruta.split(/[/\\]/).pop() || etiqueta, bytes: datos } : null
}

const ECUACION = { id: 'arc_ecuacion', grupo: 'arc_adentro', peso: 60, fuerza: 'fuerte', texto: 'Usa el editor de ecuaciones viejo de Office, una falla conocida para meter virus con solo abrirlo.' }

function objetosAdentro(ole, bytes, adentro) {
  const senales = []
  const ecuaciones = ole.entradas.filter((entrada) => /^Equation Native$/i.test(entrada.nombre))
  if (ecuaciones.some((entrada) => ecuacionConTrampa(entrada.leer()))) senales.push(ECUACION)
  for (const entrada of ole.entradas) {
    if (/\u0001Ole10Native$/i.test(entrada.nombre)) {
      const datos = entrada.leer()
      const senal = senalDeIncrustado(empaquetado(datos.subarray(4)), null)
      const archivo = senal ? null : archivoDeOle10(datos)
      if (senal) senales.push(senal)
      else if (archivo) adentro.push(archivo)
      else if (!ecuaciones.length && delEditorViejo(bytes)) senales.push(ECUACION)
    }
    if (/^Package$/i.test(entrada.nombre)) adentro.push({ nombre: 'documento', bytes: entrada.leer() })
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
    if (ole) objetos.push({ ole, datos })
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

const nada = (cambios) => ({ senales: [], texto: '', enlaces: [], adentro: [], ...cambios })

export function leerDocumentoOle(bytes) {
  const ole = leerOle(bytes)
  if (!ole) return nada({ ilegible: true })
  const senales = []
  const adentro = []
  const hay = (patron) => ole.entradas.find((entrada) => patron.test(entrada.ruta))
  if (hay(/^EncryptedPackage$/i)) return nada({ senales: [CON_CLAVE], cifrado: true })
  const libro = hay(/^(?:Workbook|Book)$/i)
  const contenidoLibro = libro?.leer()
  if (contenidoLibro && cifradoBiff(contenidoLibro)) return nada({ senales: [CON_CLAVE], cifrado: true })
  const documento = hay(/^WordDocument$/i)
  const contenidoDoc = documento?.leer()
  if (contenidoDoc && contenidoDoc[11] & 1) return nada({ senales: [CON_CLAVE], cifrado: true })

  const viejas = Boolean(contenidoLibro && hojasViejas(contenidoLibro))
  if (tieneMacros(ole) || viejas) senales.push(...senalDeMacros(codigoDeMacros(ole), { viejas }))
  const presentacion = hay(/^PowerPoint Document$/i)
  if (presentacion && hay(/^Current User$/i)?.leer()[12] === 0xdf) return nada({ senales: [CON_CLAVE], cifrado: true })
  const contenidoPpt = presentacion?.leer()
  senales.push(...objetosAdentro(ole, bytes, adentro))
  for (const { ole: parte, datos } of contenidoPpt ? objetosDePresentacion(contenidoPpt) : []) {
    if (tieneMacros(parte)) senales.push(...senalDeMacros(codigoDeMacros(parte)))
    senales.push(...objetosAdentro(parte, datos, adentro))
  }
  const textos = [contenidoDoc, contenidoLibro].filter(Boolean).map(textoViejo).join('\n')
  if (/(?:^|[\s\u0013])ddeauto?(?:\s|$)/i.test(textos) || (/(?:^|\n)cmd(?:\.exe)?$/im.test(textos) && /\/c /i.test(textos))) senales.push(DDE)
  const texto = contenidoPpt ? `${textoViejo(contenidoPpt)}\n${textos}` : textos
  return nada({ senales: sinRepetir(senales), texto, enlaces: direccionesEn(texto), adentro, ilegible: ole.agotado })
}

function textoViejo(bytes) {
  const tramos = textosDelBinario(bytes, { minimo: 5, conTildes: true }).split('\n')
  return tramos.filter((tramo) => tramo.replace(/[^ -~]/g, '').length >= tramo.length * 0.8).join('\n')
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

const enRenglones = (partes, separador = '\n\n') => partes.map(sinEtiquetas).filter((linea) => linea.trim()).join(separador)
const parrafosDe = (xml) =>
  enRenglones(separar(xml, /<p[ >]/, '</p>').adentro.map((parrafo) => separar(parrafo, /<instrText/, '</instrText>').afuera.replace(/<(?:tab|br|cr)(?:\s[^<>]*)?\/?>/g, ' ')))
const celdasDe = (xml) => enRenglones(separar(xml, /<(?:si|is|text|Data)[ >]/, /<\/(?:si|is|text|Data)>/).adentro, '\n')

function ordenesDeCampo(xml) {
  const partidas = separar(xml, /<instrText[ >]/, '</instrText>').adentro.map((orden) => decodificarEntidades(orden.slice(orden.indexOf('>') + 1))).join('')
  const simples = [...xml.matchAll(/\sw:instr\s*=\s*(?:"([^"]*)"|'([^']*)')/g)].map((hallado) => decodificarEntidades(hallado[1] ?? hallado[2])).join('\n')
  return `${partidas}\n${simples}`
}

const TRAE_DDE = /(?:^|\s)dde(?:auto)?\s/i

function partesDe(bytes, { entradas, incompleto }) {
  let queda = PESO_DEL_DOCUMENTO
  const partes = {
    ilegible: incompleto,
    buscar(patron) {
      const halladas = entradas.filter((entrada) => patron.test(entrada.nombre))
      if (halladas.length > LIMITE_PARTES) partes.ilegible = true
      return halladas.slice(0, LIMITE_PARTES)
    },
    sacar(entrada, limite = 32_000_000) {
      const { datos = null, completo = false } = (queda > 0 && abrirDelZip(bytes, entrada, { limite: Math.min(limite, queda) })) || {}
      if (!completo) partes.ilegible = true
      queda -= datos?.length ?? 0
      return datos
    },
    xml: (entrada, limite) => sinPrefijos(deXml(partes.sacar(entrada, limite))),
  }
  return partes
}

function programaSuelto(entradas, comunes = null) {
  const suelto = entradas.find((entrada) => !comunes?.test(entrada.nombre) && RIESGOSOS.has(tipoPorExtension(entrada.nombre)?.clase))
  return suelto ? [senalDeIncrustado(suelto.nombre, null)] : []
}

const PRINCIPAL = { docx: /^word\/document\d*\.xml$/i, xlsx: /^xl\/workbook\.(?:xml|bin)$/i, pptx: /^ppt\/presentation\.xml$/i }

const ES_DOCUMENTO = /^(?:WordDocument|Workbook|Book|PowerPoint Document|EncryptedPackage)$|(?:^|\/)VBA\/dir$/i
const CON_TEXTO = {
  docx: [/^word\/document\d*\.xml$/i, /^word\/(?!document\d*\.|(?:styles\w*|settings|webSettings|fontTable|numbering|people|comments[A-Z]\w*)\.xml$)[^/]+\.xml$/],
  xlsx: [/^xl\/sharedStrings\.xml$/i, /^xl\/(?:drawings\/[^/]+|comments\d*|threadedComments\/[^/]+)\.xml$/i],
  pptx: [/^ppt\/slides\/[^/]+\.xml$/i],
}
const ORDEN_EN_ENLACE = /^(?:file:\/*)?(?:[a-z]:[\\/](?:[\w.%-]+[\\/])*)?(?:cmd|powershell|pwsh|mshta|wscript|cscript|rundll32|regsvr32|certutil)(?:\.exe)?(?:[\s%"']|$)/i
const ENLACE_QUE_EJECUTA = { ...DDE, texto: 'Uno de sus enlaces ejecuta una orden en tu computadora en vez de abrir un sitio.' }

function deLasRelaciones(lista) {
  const senales = []
  const enlaces = []
  for (const relacion of lista) {
    if (!relacion.externa) continue
    if (/ms-msdt:|mhtml:|x-usc:|search-ms:/i.test(relacion.destino)) {
      senales.push({ ...PLANTILLA, id: 'arc_falla_office', peso: 70, texto: 'Usa una falla conocida de Office para ejecutar algo con solo abrirlo.' })
    } else if (['attachedtemplate', 'oleobject', 'frame', 'subdocument', 'webextension'].includes(relacion.tipo) && /^(?:https?:)?[\\/]{2}/i.test(relacion.destino)) {
      senales.push(PLANTILLA)
    } else if (relacion.tipo === 'hyperlink' && ORDEN_EN_ENLACE.test(relacion.destino)) senales.push(ENLACE_QUE_EJECUTA)
    const destino = relacion.tipo === 'hyperlink' ? direccionCompleta(relacion.destino) : ''
    if (esWeb(destino)) enlaces.push(destino)
  }
  return { senales, enlaces }
}

function deLasHojas({ buscar, sacar }) {
  const textos = []
  const enlaces = []
  for (const entrada of buscar(/^xl\/(?:sharedStrings|worksheets\/[^/]+)\.bin$/i)) textos.push(textosDelBinario(sacar(entrada) ?? new Uint8Array(), { minimo: 4, conTildes: true }))
  for (const entrada of buscar(/^xl\/worksheets\/[^/]+\.xml$/i)) {
    const xml = deXml(sacar(entrada))
    enlaces.push(...destinosDeFormulas(xml), ...direccionesDelXml(xml))
    if (/<(?:[\w.-]+:)?is[ >]/.test(xml)) textos.push(celdasDe(sinPrefijos(xml)))
  }
  return { texto: textos.filter(Boolean).join('\n'), enlaces }
}

function deLoPegado({ buscar, sacar }) {
  const leidos = buscar(/^(?!docProps\/|customXml\/).*\.(?:x?html?|mht(?:ml)?|rtf|txt)$/i).map((entrada) => {
    const bytes = sacar(entrada) ?? new Uint8Array()
    if (/\.rtf$/i.test(entrada.nombre)) return leerRtf(bytes)
    if (/\.txt$/i.test(entrada.nombre)) return { texto: deXml(bytes), enlaces: direccionesEn(deXml(bytes)), senales: [] }
    const paginas = /\.mht/i.test(entrada.nombre) ? leerPartes(bytes).partes.filter((parte) => /html/.test(parte.tipo)).map((parte) => parte.texto) : [deXml(bytes)]
    const pagina = leerHtml(paginas.join('\n'))
    return { texto: pagina.texto, enlaces: pagina.enlaces.map((enlace) => enlace.href).filter(esWeb), senales: [] }
  })
  return { texto: leidos.map((leido) => leido.texto).join('\n\n'), enlaces: leidos.flatMap((leido) => leido.enlaces), senales: leidos.flatMap((leido) => leido.senales) }
}

export function leerDocumentoZip(bytes, zip, id) {
  const senales = programaSuelto(zip.entradas)
  const adentro = []
  const partes = partesDe(bytes, zip)
  const { buscar, sacar, xml: leerXml } = partes
  if (!abrirDelZip(bytes, buscar(PRINCIPAL[id])[0], { limite: 200 })?.datos.length) partes.ilegible = true

  const proyecto = buscar(/(?:^|\/)vbaProject\.bin$/i)[0]
  const hojasViejasAdentro = buscar(/(?:^|\/)macrosheets\//i)
  if (proyecto || hojasViejasAdentro.length) {
    const ole = proyecto ? leerOle(sacar(proyecto)) : null
    senales.push(...senalDeMacros(codigoDeMacros(ole), { viejas: hojasViejasAdentro.length > 0 }))
  }

  const textos = []
  const campos = []
  const sueltos = []
  for (const entrada of CON_TEXTO[id].flatMap(buscar)) {
    const xml = leerXml(entrada)
    textos.push(id === 'xlsx' && !/drawings\//i.test(entrada.nombre) ? celdasDe(xml) : parrafosDe(xml))
    if (id === 'docx') campos.push(ordenesDeCampo(xml))
    sueltos.push(...destinosDeAtributos(xml, 'href'))
  }
  if (campos.some((ordenes) => TRAE_DDE.test(ordenes))) senales.push(DDE)

  const externos = deLasRelaciones(buscar(/_rels\/[^/]+\.rels$/i).flatMap((entrada) => relaciones(deXml(sacar(entrada, 4_000_000)))))
  const hojas = id === 'xlsx' ? deLasHojas(partes) : { texto: '', enlaces: [] }
  const pegado = id === 'docx' ? deLoPegado(partes) : { texto: '', enlaces: [], senales: [] }
  senales.push(...externos.senales, ...pegado.senales)

  for (const entrada of buscar(/^xl\/externalLinks\/externalLink\d+\.(?:xml|bin)$/i)) {
    const xml = deXml(sacar(entrada, 4_000_000))
    if (/ddeService\s*=\s*"[^"]*(?:cmd|powershell|mshta|msexcel|wscript)/i.test(xml) || /c\0m\0d/i.test(xml)) senales.push(DDE)
  }

  for (const entrada of buscar(/(?:^|\/)(?:embeddings|activeX)\/[^/]+$|\.(?:doc|dot|xls|xlt|ppt|pot)[xmb]?$/i)) {
    const contenido = sacar(entrada)
    if (!contenido) continue
    const ole = leerOle(contenido)
    const senal = ole ? null : senalDeIncrustado(entrada.nombre, contenido)
    if (senal) senales.push(senal)
    if (ole) senales.push(...objetosAdentro(ole, contenido, adentro))
    if (ole ? ole.entradas.some((una) => ES_DOCUMENTO.test(una.ruta)) : !senal && !/activeX\//i.test(entrada.nombre)) adentro.push({ nombre: entrada.nombre.split('/').pop(), bytes: contenido })
  }

  const texto = [...textos, hojas.texto, pegado.texto].filter(Boolean).join('\n\n')
  if (HABILITAR.test(texto.slice(0, 6000))) senales.push(PIDE_HABILITAR)
  const enlaces = juntarEnlaces(externos.enlaces, destinosDeCampos(campos.join('\n')), sueltos, hojas.enlaces, pegado.enlaces, direccionesEn(texto))
  return nada({ senales: sinRepetir(senales), texto, enlaces, adentro, ilegible: partes.ilegible })
}

const EN_BINARIO = /<(?:[\w.-]+:)?(?:binary-?data|binData)\b[^<>]*>[^<]*/gi
const MACRO_LIBRE = /^(?:Basic\/(?:.+\/)?(?!(?:script|dialog)-l[bc]\.)[^/]+\.(?:xml|xba)|Scripts\/.+\.(?:py|js|bsh|java|class|jar))$/i
const AL_ABRIR_LIBRE = /<event-listener\b[^<>]*\bscript:event-name\s*=\s*"(?:dom:(?:load|focus(?:in)?)|office:(?:load-finished|new|start-app))"/i
const DE_AFUERA_LIBRE = /<(?:floating-frame|object(?:-ole)?|plugin|applet)\b[^<>]*\bxlink:href\s*=\s*"(?:(?:https?|file):)?(?:\/\/|\\\\)[^/"\\]/i
const IMAGEN_LIBRE = /<(?:image|fill-image|background-image|sound)\s[^<]*/gi

function loEscritoLibre(contenido) {
  const parrafos = separar(contenido, /<(?:p|h)[ >]/, /<\/(?:p|h)>/).adentro.map((parrafo) => parrafo.replace(/<(?:s|tab|line-break)(?:\s[^<>]*)?\/>/g, ' '))
  const texto = enRenglones(parrafos)
  const enlaces = juntarEnlaces(destinosDeAtributos(contenido.replace(IMAGEN_LIBRE, ''), 'xlink:href'), destinosDeFormulas(contenido), direccionesEn(texto))
  const senales = [...(DE_AFUERA_LIBRE.test(contenido) ? [PLANTILLA] : []), ...(HABILITAR.test(texto.slice(0, 6000)) ? [PIDE_HABILITAR] : [])]
  return { senales, texto, enlaces }
}

export function leerLibrePlano(texto) {
  const contenido = sinPrefijos(texto.replace(EN_BINARIO, ''))
  const macros = separar(contenido, /<source-code[ >]/, '</source-code>').adentro
  const escrito = loEscritoLibre(contenido)
  const senales = macros.length ? senalDeMacros(macros.map(sinEtiquetas).join('\n'), { alAbrir: AL_ABRIR_LIBRE.test(contenido) }) : []
  return nada({ ...escrito, senales: sinRepetir([...senales, ...escrito.senales]) })
}

export function leerDocumentoLibre(bytes, zip) {
  const senales = programaSuelto(zip.entradas, /^(?:Basic|Scripts)\//i)
  const adentro = []
  const partes = partesDe(bytes, zip)
  const { buscar, sacar, xml } = partes
  if (buscar(/^META-INF\/manifest\.xml$/i).some((entrada) => /<encryption-data\b/i.test(xml(entrada)))) return nada({ senales: [CON_CLAVE], cifrado: true })
  const contenido = [buscar(/^content\.xml$/i)[0], ...buscar(/^(?:styles|.+\/content)\.xml$/i)].map((entrada) => xml(entrada)).join('\n')
  const macros = buscar(MACRO_LIBRE)
  if (macros.length) senales.push(...senalDeMacros(macros.map((entrada) => sinEtiquetas(deXml(sacar(entrada)))).join('\n'), { alAbrir: AL_ABRIR_LIBRE.test(contenido) }))
  for (const entrada of buscar(/^Object \d+$/i)) {
    const objeto = sacar(entrada)
    const ole = leerOle(objeto)
    if (ole) senales.push(...objetosAdentro(ole, objeto, adentro))
  }
  const escrito = loEscritoLibre(contenido)
  return nada({ ...escrito, senales: sinRepetir([...senales, ...escrito.senales]), adentro, ilegible: partes.ilegible })
}

export function leerLibro(bytes, zip) {
  const partes = partesDe(bytes, zip)
  const paginas = partes.buscar(/\.x?html?$/i).map((entrada) => destinosDeAtributos(deXml(partes.sacar(entrada)), 'href'))
  return nada({ senales: programaSuelto(zip.entradas, /\.js$/i), enlaces: juntarEnlaces(...paginas), ilegible: partes.ilegible })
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

const LARGO_DEL_RTF = 40_000_000
const TEXTO_DEL_RTF = 3_000_000
const CAMPO_DEL_RTF = 8000
const HEXA = tablaDe(/[0-9a-f\r\n]/i)
const MUCHO_HEXA = 300

function incrustadosDelRtf(limpio, adentro) {
  if (/0002ce02|4571756174696f6e2e33/.test(limpio)) return [ECUACION]
  const paquete = limpio.indexOf('5061636b616765')
  if (paquete !== -1) {
    const objeto = deHexa(limpio.slice(paquete + 16))
    const senal = senalDeIncrustado(empaquetado(objeto.subarray(0, 3000)), null)
    const archivo = senal ? null : archivoDeOle10(objeto.subarray(8))
    if (archivo) adentro.push(archivo)
    return senal ? [senal] : []
  }
  const documento = limpio.indexOf('d0cf11e0a1b11ae1')
  if (documento === -1) return []
  const bytes = deHexa(limpio.slice(documento))
  const ole = leerOle(bytes)
  if (ole?.entradas.some((una) => ES_DOCUMENTO.test(una.ruta))) adentro.push({ nombre: 'documento', bytes })
  return ole ? objetosAdentro(ole, bytes, adentro) : []
}

function camposDelRtf(crudo) {
  const ordenes = []
  for (const { index } of crudo.matchAll(/\\fldinst(?![a-z])/gi)) {
    ordenes.push(textoDeRtf(crudo.slice(index + 8, index + 8 + CAMPO_DEL_RTF).split('\\fldrslt', 1)[0]))
    if (ordenes.length > ENLACES_MAXIMOS) break
  }
  return ordenes.join('\n')
}

export function leerRtf(bytes) {
  const crudo = new TextDecoder('windows-1252').decode(bytes.subarray(0, LARGO_DEL_RTF))
  const senales = []
  const adentro = []
  const plano = crudo.replace(/\{\\\*?\\?(?:bin|\*)[^{}]{0,40}\}/g, '')
  const datos = objetosDelRtf(plano)
  for (const hexa of datos) senales.push(...incrustadosDelRtf(hexa.replace(/[^0-9a-f]/gi, '').toLowerCase(), adentro))
  if (/(?<!\\)\\objupdate/i.test(crudo) && datos.length) senales.push({ id: 'arc_rtf_solo', grupo: 'arc_plantilla', peso: 35, fuerza: 'media', texto: 'Trae un objeto que se activa solo al abrir el documento.' })
  if (/\{\\\*\\template\s+(?:https?:|\\\\\\\\)/i.test(crudo)) senales.push(PLANTILLA)
  const ligero = sinCorridas(crudo, HEXA, MUCHO_HEXA)
  const ordenes = camposDelRtf(ligero)
  if (/\\fldinst[^}]{0,200}\bdde(?:auto)?\b/i.test(crudo) || TRAE_DDE.test(ordenes)) senales.push(DDE)
  const texto = textoDeRtf(ligero.slice(0, TEXTO_DEL_RTF))
  if (HABILITAR.test(texto.slice(0, 6000))) senales.push(PIDE_HABILITAR)
  const enlaces = juntarEnlaces(destinosDeCampos(ordenes), direccionesEn(texto))
  return nada({ senales: sinRepetir(senales), texto, enlaces, adentro, ilegible: bytes.length > LARGO_DEL_RTF || ligero.length > TEXTO_DEL_RTF })
}

const cifraHexa = (codigo) => (codigo < 58 ? codigo - 48 : codigo - 87)

function deHexa(texto) {
  const bytes = new Uint8Array(Math.floor(texto.length / 2))
  for (let i = 0; i < bytes.length; i += 1) bytes[i] = (cifraHexa(texto.charCodeAt(i * 2)) << 4) | cifraHexa(texto.charCodeAt(i * 2 + 1))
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
    .replace(/\\'([0-9a-f]{2})/gi, (_, hexa) => LETRAS_DE_WINDOWS[Number.parseInt(hexa, 16)])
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
  return nada({ senales: sinRepetir(senales), enlaces: direccionesEn(textosDelBinario(bytes)) })
}

function entre(texto, abre, cierra, lugar) {
  const inicio = texto.indexOf(abre, lugar)
  const fin = texto.indexOf(cierra, inicio)
  return inicio === -1 || fin === -1 ? '' : texto.slice(inicio + abre.length, fin)
}

const FIRMA_DE_PROYECTO = 'ActiveMime'

export function senalesDeProyecto(partes) {
  const proyecto = partes.map((parte) => parte.bytes).find((bytes) => bytes?.length > 60 && String.fromCharCode(...bytes.subarray(0, FIRMA_DE_PROYECTO.length)) === FIRMA_DE_PROYECTO)
  if (!proyecto) return []
  for (let i = proyecto.indexOf(0x78, FIRMA_DE_PROYECTO.length); i !== -1 && i < 1000; i = proyecto.indexOf(0x78, i + 1)) {
    const ole = leerOle(inflar(proyecto.subarray(i), { limite: 8_000_000, zlib: true }).datos)
    if (ole) return senalDeMacros(codigoDeMacros(ole))
  }
  return senalDeMacros('')
}

export function leerXmlDeOffice(texto) {
  const senales = []
  const incrustado = /<w:binData[^<>]*w:name="editdata\.mso"|<pkg:part[^<>]*vbaProject\.bin/i.test(texto)
  const desde = texto.search(/vbaProject\.bin"[\s\S]{0,400}?<pkg:binaryData>/i)
  const proyecto = desde === -1 ? '' : entre(texto, '<pkg:binaryData>', '</pkg:binaryData>', desde)
  if (incrustado) senales.push(...senalDeMacros(proyecto ? codigoDeMacros(leerOle(deBase64(proyecto))) : ''))
  const xml = sinPrefijos(texto.replace(EN_BINARIO, ''))
  const ordenes = ordenesDeCampo(xml)
  const formulas = [...xml.matchAll(/ss:formula="([^"]*)"/gi)].map((hallado) => hallado[1])
  const ejecuta = (formula) => formula.slice(formula.search(/cmd|powershell|mshta|$/i)).includes('|')
  if (TRAE_DDE.test(ordenes) || formulas.some(ejecuta)) senales.push(DDE)
  const externos = deLasRelaciones(separar(xml, /<Relationships[ >]/, '</Relationships>').adentro.flatMap(relaciones))
  const escrito = [parrafosDe(xml), celdasDe(xml)].filter(Boolean).join('\n\n')
  if (HABILITAR.test(escrito.slice(0, 6000))) senales.push(PIDE_HABILITAR)
  const enlaces = juntarEnlaces(externos.enlaces, destinosDeCampos(ordenes), destinosDeAtributos(xml, 'href|ss:href|w:dest'), destinosDeFormulas(xml), direccionesEn(escrito))
  return nada({ senales: sinRepetir([...senales, ...externos.senales]), texto: escrito, enlaces })
}
