import { tipoPorExtension } from './tipoArchivo.js'
import { abrirPdf, esDiccionario, esTexto, textoDePdf } from './pdfCrudo.js'

const DE_CALCULO = /AF(?:Number|Date|Time|Percent|Special|Simple|Range|Merge|Exact|Extract|Make|Parse|Build)\w*\s*\([^;{}]*\)/g
const JS_MALO = /exportdataobject\s*\([\s\S]{0,200}nlaunch|collab\.(?:collectemailinfo|geticon)|media\.newplayer|util\.printf\s*\(\s*["']%\d{4,}|unescape\s*\(\s*["']%u|(?:%u[0-9a-f]{4}){6,}|spell\.customdictionaryopen|app\.openintocalendar|syncannotscan|eval\s*\(\s*(?:unescape|string\.fromcharcode|atob|this\.|event\.)/i
const JS_QUE_SALE = /app\.launchurl|this\.(?:submitform|geturl)|(?<!\w)geturl\s*\(|xfa\.host\.gotourl|app\.mailmsg|net\.http/i
const PIDE_CLAVE = /pass|clave|contrase|token|(?<![a-z])pin(?![a-z])/i
const PIDE_TARJETA = /cvv|cvc|tarjeta|card.?number|vencimiento de la tarjeta/i

const AL_ABRIR_DOCUMENTO = new Set(['O', 'WC', 'WS', 'DS', 'WP', 'DP', 'PO', 'PV'])

export function claseDeJs(codigo) {
  const limpio = String(codigo ?? '').replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, '')
  if (JS_MALO.test(limpio)) return 'malo'
  if (JS_QUE_SALE.test(limpio)) return 'sale'
  const resto = limpio.replace(DE_CALCULO, '').replace(/[\s;{}]+/g, '')
  if (!resto) return 'calculo'
  return 'comun'
}

function nombreDeArchivo(pdf, ficha) {
  for (const clave of ['UF', 'F', 'Unix', 'DOS', 'Mac']) {
    const valor = pdf.campo(ficha, clave)
    if (esTexto(valor)) return textoDePdf(valor)
  }
  return ''
}

function destinoDe(pdf, valor) {
  const resuelto = pdf.resolver(valor)
  if (esTexto(resuelto)) return textoDePdf(resuelto)
  if (!esDiccionario(resuelto)) return ''
  return nombreDeArchivo(pdf, resuelto)
}

function codigoDe(pdf, valor) {
  const resuelto = pdf.resolver(valor)
  if (esTexto(resuelto)) return textoDePdf(resuelto)
  const objeto = [...pdf.objetos.values()].find((uno) => uno.valor === resuelto)
  const datos = objeto ? pdf.datosDe(objeto, { limite: 2_000_000 }) : null
  return datos ? textoDePdf(String.fromCharCode(...datos.subarray(0, 60_000))) : ''
}

function recorrer(valor, visitar, nivel = 0) {
  if (nivel > 30) return
  if (Array.isArray(valor)) for (const uno of valor) recorrer(uno, visitar, nivel + 1)
  else if (esDiccionario(valor)) {
    visitar(valor)
    for (const uno of valor.values()) recorrer(uno, visitar, nivel + 1)
  }
}

export function leerEstructura(entrada) {
  const pdf = abrirPdf(entrada)
  const { campo, resolver } = pdf
  const automaticas = new Set()
  const marcar = (accion, nivel = 0) => {
    const resuelta = resolver(accion)
    if (!esDiccionario(resuelta) || automaticas.has(resuelta) || nivel > 10) return
    automaticas.add(resuelta)
    const siguiente = campo(resuelta, 'Next')
    for (const una of Array.isArray(siguiente) ? siguiente : [siguiente]) marcar(una, nivel + 1)
  }
  marcar(campo(pdf.catalogo, 'OpenAction'))
  const nombrados = campo(campo(pdf.catalogo, 'Names'), 'JavaScript')
  const guiones = new Set()
  const deNombres = (nodo, nivel = 0) => {
    const resuelto = resolver(nodo)
    if (!esDiccionario(resuelto) || nivel > 12) return
    for (const valor of campo(resuelto, 'Names') ?? []) {
      const accion = resolver(valor)
      if (esDiccionario(accion)) marcar(accion)
    }
    for (const hijo of campo(resuelto, 'Kids') ?? []) deNombres(hijo, nivel + 1)
  }
  deNombres(nombrados)

  const vistos = new Set()
  const salida = { enlaces: [], automaticos: [], lanzamientos: [], envios: [], otros: [], javascript: [], adjuntos: [], campos: [], multimedia: false, xfa: false, importa: false }
  const visitar = (mapa) => {
    if (vistos.has(mapa)) return
    vistos.add(mapa)
    const gatillos = campo(mapa, 'AA')
    if (esDiccionario(gatillos)) for (const [cuando, accion] of gatillos) if (AL_ABRIR_DOCUMENTO.has(cuando)) marcar(accion)
    if (campo(mapa, 'EF')) salida.adjuntos.push({ nombre: nombreDeArchivo(pdf, mapa), ficha: campo(mapa, 'EF') })
    if (campo(mapa, 'Subtype') === '/RichMedia' || campo(mapa, 'Subtype') === '/3D' || campo(mapa, 'Subtype') === '/Screen') salida.multimedia = true
    if (mapa.has('XFA')) salida.xfa = true
    if (campo(mapa, 'FT') === '/Tx') {
      salida.campos.push([mapa.get('T'), mapa.get('TU')].map((valor) => textoDePdf(resolver(valor) ?? '')).join(' ').trim())
    }
  }
  for (const objeto of pdf.todos) recorrer(objeto.valor, visitar)

  for (const mapa of vistos) {
    const tipo = campo(mapa, 'S')
    const solo = automaticas.has(mapa)
    if (tipo === '/URI') {
      const direccion = textoDePdf(campo(mapa, 'URI') ?? '')
      if (direccion) salida[solo ? 'automaticos' : 'enlaces'].push(direccion.trim())
    } else if (tipo === '/Launch') {
      const windows = campo(mapa, 'Win')
      const orden = [destinoDe(pdf, mapa.get('F')), destinoDe(pdf, windows?.get?.('F')), textoDePdf(campo(windows, 'P') ?? '')].filter(Boolean).join(' ')
      salida.lanzamientos.push({ orden, solo })
    } else if (tipo === '/SubmitForm') salida.envios.push(destinoDe(pdf, mapa.get('F')))
    else if (tipo === '/ImportData') salida.importa = true
    else if (tipo === '/GoToR' || tipo === '/GoToE') salida.otros.push({ destino: destinoDe(pdf, mapa.get('F')), solo })
    else if ((tipo === '/JavaScript' || (mapa.has('JS') && !tipo)) && mapa.has('JS')) {
      const codigo = codigoDe(pdf, mapa.get('JS'))
      if (!guiones.has(codigo)) {
        guiones.add(codigo)
        salida.javascript.push({ codigo, solo, clase: claseDeJs(codigo) })
      }
    }
  }
  for (const adjunto of salida.adjuntos) {
    const referencia = [...adjunto.ficha.values()].find(Boolean)
    const objeto = referencia && 'numero' in referencia ? pdf.objetos.get(referencia.numero) : null
    adjunto.bytes = objeto && !pdf.cifrado ? pdf.datosDe(objeto, { limite: 12_000_000 }) : null
    delete adjunto.ficha
  }

  const comienzo = pdf.fuente.slice(0, 1100).indexOf('%PDF-')
  const ultimo = pdf.fuente.lastIndexOf('%%EOF')
  const cola = ultimo === -1 ? '' : pdf.fuente.slice(ultimo + 5, ultimo + 5 + 3_000_000)
  return {
    ...salida,
    disfrazados: [...pdf.disfrazados].filter((nombre) => /^(?:JavaScript|JS|OpenAction|AA|Launch|EmbeddedFile|URI|SubmitForm|RichMedia|ObjStm|FlateDecode)$/.test(nombre)),
    cifrado: pdf.cifrado,
    objetos: pdf.todos.length,
    paginas: [...vistos].filter((mapa) => mapa.get('Type') === '/Page').length,
    antes: comienzo > 0 && /MZ|<html|<script|PK\u0003\u0004|<hta/i.test(pdf.fuente.slice(0, comienzo)),
    despues: /PK\u0003\u0004[\s\S]{26}[\s\S]{0,120}\.(?:exe|js|vbs|lnk|hta|bat|class|apk)|<script|<hta:|MZ[\s\S]{58,62}[\s\S]{0,400}PE\0\0/i.test(cola),
  }
}

export function senalesDeEstructura(datos, verAdjunto = null) {
  const senales = []
  const sumar = (id, grupo, peso, fuerza, texto) => senales.push({ id, grupo, peso, fuerza, texto })
  const js = (clase) => datos.javascript.some((uno) => uno.clase === clase)

  if (js('malo')) sumar('pdf_js_malo', 'pdf_js', 70, 'fuerte', 'Trae código preparado para aprovechar una falla del lector de PDF.')
  else if (js('sale')) sumar('pdf_js_sale', 'pdf_js', 40, 'media', 'Trae código que te manda a un sitio o envía datos afuera.')
  else if (js('comun')) {
    const deFormulario = datos.campos.length > 0 && !datos.javascript.some((uno) => uno.solo && uno.clase === 'comun')
    if (deFormulario) sumar('pdf_js_formulario', 'pdf_js', 8, 'debil', 'Trae código que revisa lo que escribís en el formulario. Algunos formularios oficiales lo usan.')
    else sumar('pdf_js', 'pdf_js', 20, 'media', 'Trae código (JavaScript). Una factura o un comprobante no lo necesita.')
  }
  if (datos.lanzamientos.length) {
    const programa = datos.lanzamientos.some(({ orden }) => /cmd|powershell|mshta|wscript|cscript|rundll|\.(?:exe|bat|cmd|vbs|js|hta|lnk|scr|ps1)(?![a-z])/i.test(orden) || !orden)
    if (programa) sumar('pdf_lanza', 'pdf_lanza', 65, 'fuerte', 'Intenta abrir un programa de tu computadora.')
    else sumar('pdf_abre_archivo', 'pdf_lanza', 25, 'media', 'Intenta abrir otro archivo de tu computadora.')
  }
  if (datos.automaticos.length) sumar('pdf_sitio_solo', 'pdf_auto', 40, 'fuerte', 'Apenas lo abrís intenta mandarte a un sitio.')
  else if (datos.javascript.some((uno) => uno.solo && ['comun', 'sale'].includes(uno.clase))) sumar('pdf_solo', 'pdf_auto', 15, 'media', 'Hace algo solo apenas lo abrís.')
  const deRed = datos.otros.some(({ destino }) => /^(?:\\\\|\/\/|file:\/\/[^/])/i.test(destino))
  if (deRed) sumar('pdf_red', 'pdf_red', 55, 'fuerte', 'Abre un archivo de otra computadora. Así roban la clave de Windows.')
  else if (datos.importa || datos.otros.some(({ solo }) => solo)) sumar('pdf_otro_archivo', 'pdf_otro', 20, 'media', 'Intenta abrir otro archivo.')
  if (datos.multimedia) sumar('pdf_multimedia', 'pdf_multimedia', 15, 'media', 'Trae un objeto multimedia que se ejecuta adentro del PDF.')

  const campos = datos.campos.join(' \n ')
  const clave = PIDE_CLAVE.test(campos)
  const tarjeta = PIDE_TARJETA.test(campos)
  const afuera = datos.envios.some((destino) => /^https?:/i.test(destino))
  if (clave || tarjeta) sumar('pdf_pide', 'pdf_formulario', afuera ? 60 : 40, 'fuerte', `Tiene un formulario que pide ${clave ? 'una clave' : 'los datos de tu tarjeta'}.`)
  else if (afuera) sumar('pdf_envia', 'pdf_formulario', 25, 'media', 'Lo que escribas en el formulario se manda a un sitio de internet.')

  if (datos.disfrazados.length) sumar('pdf_disfrazado', 'pdf_esconde', 35, 'fuerte', 'Escribe sus órdenes disfrazadas para que los antivirus no las reconozcan.')
  if (datos.antes || datos.despues) sumar('pdf_doble', 'pdf_esconde', 55, 'fuerte', 'Tiene otro archivo pegado adentro: según con qué lo abras, es un PDF o un programa.')

  const lista = []
  for (const adjunto of datos.adjuntos) {
    const leido = verAdjunto?.(adjunto) ?? null
    const tipo = tipoPorExtension(adjunto.nombre)
    const peligro = leido ? leido.nivel : ['programa', 'orden', 'disco'].includes(tipo?.clase) ? 'rojo' : 'verde'
    lista.push({ nombre: adjunto.nombre, nivel: peligro, tipo: leido?.tipo ?? tipo })
  }
  const peor = lista.find((uno) => uno.nivel === 'rojo') ?? lista.find((uno) => uno.nivel === 'amarillo')
  if (peor?.nivel === 'rojo') sumar('pdf_adjunto_malo', 'pdf_adjunto', 65, 'fuerte', `Trae escondido adentro ${peor.tipo?.nombre ?? 'un archivo'} que puede hacerle daño a tu equipo.`)
  else if (peor) sumar('pdf_adjunto_dudoso', 'pdf_adjunto', 30, 'media', `Trae adentro ${peor.tipo?.nombre ?? 'otro archivo'} para que lo abras.`)
  else if (lista.some((uno) => ['pagina', 'comprimido'].includes(uno.tipo?.clase))) sumar('pdf_adjunto', 'pdf_adjunto', 20, 'media', 'Trae otros archivos escondidos adentro.')
  return { senales, adjuntos: lista }
}
