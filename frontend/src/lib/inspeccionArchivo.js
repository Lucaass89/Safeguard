import { esTar, leerDisco, leerGzip, leerRar, leerTar } from './comprimidos.js'
import { leerDocumentoLibre, leerDocumentoOle, leerDocumentoZip, leerLibrePlano, leerLibro, leerOneNote, leerRtf, leerXmlDeOffice, senalesDeProyecto, sinRepetir } from './documentosOffice.js'
import { leerManifiesto, poderesDe } from './manifiestoApk.js'
import { direccionesEn, LARGO_DE_ORDENES, leerOrdenes, sumarDirecciones, textosDelBinario } from './ordenes.js'
import { leerPagina, leerPaginaGuardada, leerSvg, textoDeBytes } from './paginaAdjunta.js'
import { leerEstructura, senalesDeEstructura } from './pdfEstructura.js'
import { senalesDePrograma } from './programas.js'
import { nivelPorPuntaje, nuevaSenal, puntajeFinal } from './puntaje.js'
import { leerTextoDeArchivo } from './textoDeArchivo.js'
import { extensionDe, nombreLegible, noCoincide, tipoPorExtension, tipoReal, trucosDelNombre } from './tipoArchivo.js'
import { abrirDelZip, leerZip, sacarDelZip } from './zip.js'

export const MOTIVO_APK_ARCHIVO =
  'Es una app para instalar por fuera del Play Store. Así se instalan los virus que roban las cuentas del banco: si te la mandaron, no la instales.'

const EICAR = 'X5O!P%@AP[4\\PZX54(P^)7CC)7}$EICAR-STANDARD-ANTIVIRUS-TEST-FILE!$H+H*'
const LIMITE_NIVELES = 6
const LIMITE_ADENTRO = 3000
const PESO_ABIERTO = 60_000_000
const TIEMPO_ABRIENDO = 2500
const COMIENZO = 40_000
const LARGO_DEL_TEXTO = 12_000_000
const SE_EJECUTAN = new Set(['programa', 'orden', 'disco'])
const SIN_SORPRESAS = new Set(['imagen', 'medio'])

export const nuevaCuenta = () => ({ peso: 0, hasta: performance.now() + TIEMPO_ABRIENDO })

const senal = (id, grupo, peso, fuerza, texto) => ({ id, grupo, peso, fuerza, texto })

const ORDENES_DE = {
  descarga: 'Baja algo de internet sin preguntarte.',
}

function deOrdenes(texto, { cuentan = null } = {}) {
  return leerOrdenes(texto)
    .filter((orden) => !cuentan || cuentan.has(orden.id))
    .map((orden) => senal(`arc_orden_${orden.id}`, `arc_${orden.id}`, orden.peso, orden.fuerza, ORDENES_DE[orden.id] ?? orden.texto))
}

function verPrograma({ bytes, tipo, llega }) {
  const base = llega
    ? senal('arc_programa', 'archivo', 60, 'fuerte', `Te mandan ${tipo.nombre}. Una factura, una foto o un comprobante nunca son un programa: no lo abras.`)
    : senal('arc_programa', 'archivo', 35, 'media', `Es ${tipo.nombre}: si lo abrís, puede hacer cualquier cosa en tu equipo. Abrilo solo si lo buscaste vos en su sitio oficial.`)
  return { senales: [base, ...senalesDePrograma(bytes, tipo.id)] }
}

function verApk({ bytes, zip }) {
  const manifiesto = leerManifiesto(sacarDelZip(bytes, zip.entradas.find((entrada) => entrada.nombre === 'AndroidManifest.xml')) ?? new Uint8Array())
  const poderes = poderesDe(manifiesto).map((poder) => senal(`arc_apk_${poder.id}`, `arc_poder_${poder.id}`, poder.peso, 'media', poder.texto))
  const escondida = zip.entradas.some((entrada) => entrada.nombre !== 'AndroidManifest.xml' && /^(?:assets|res\/raw)\/.*\.(?:apk|dex|jar)$/i.test(entrada.nombre))
  return {
    senales: [
      senal('arc_apk', 'archivo', 55, 'fuerte', MOTIVO_APK_ARCHIVO),
      ...poderes,
      ...(escondida ? [senal('arc_apk_otra', 'arc_adentro', 30, 'media', 'Trae otra app escondida adentro.')] : []),
    ],
    app: manifiesto ? { paquete: manifiesto.paquete, version: manifiesto.version } : null,
  }
}

function verOrden({ bytes, nombre, tipo, llega, contexto }) {
  const binario = ['lnk', 'chm'].includes(tipo.id) || (tipo.id === 'url' && bytes[0] === 0x62 && bytes[1] === 0x70)
  const texto = binario ? textosDelBinario(bytes) : textoDeBytes(bytes.subarray(0, LARGO_DE_ORDENES))
  const extension = extensionDe(nombre)
  const senales = []
  if (tipo.id === 'lnk') senales.push(senal('arc_acceso', 'archivo', 55, 'fuerte', 'Es un acceso directo: parece un documento, pero al abrirlo ejecuta una orden en tu computadora.'))
  else if (tipo.id === 'chm') senales.push(senal('arc_ayuda', 'archivo', 45, 'fuerte', 'Es un archivo de ayuda viejo de Windows, que puede ejecutar programas al abrirlo.'))
  else if (tipo.id === 'reg') senales.push(senal('arc_registro', 'archivo', 45, 'fuerte', 'Cambia la configuración de Windows si lo abrís.'))
  else if (tipo.id === 'rdp') senales.push(senal('arc_remoto', 'archivo', 58, 'fuerte', 'Conecta tu computadora con la de otra persona y puede compartirle tus archivos.'))
  else if (tipo.id === 'mobileconfig') senales.push(senal('arc_perfil', 'archivo', 50, 'fuerte', 'Instala un perfil en tu iPhone o Mac. Puede hacer pasar tu conexión por otro lado y leer lo que hacés.'))
  else if (tipo.id === 'consulta') senales.push(senal('arc_consulta', 'archivo', 45, 'fuerte', 'Al abrirlo, Excel baja datos de internet y puede ejecutar órdenes.'))
  else if (tipo.id === 'url') {
    const destino = (texto.match(/^[ \t]*(?:url|exec|basehref)[ \t]*=[ \t]*(.+)$/im)?.[1] ?? texto.match(/<(?:string|url|deeplink)>([^<]+)</i)?.[1] ?? '').trim()
    const deOtraCompu = /^(?:file:|\\\\|\/\/)/i.test(destino) || /^[ \t]*iconfile[ \t]*=[ \t]*(?:file:)?(?:\\\\|\/\/)[^\\/]/im.test(texto)
    if (deOtraCompu) senales.push(senal('arc_acceso_red', 'archivo', 58, 'fuerte', 'Es un acceso directo que abre un archivo de otra computadora.'))
    else senales.push(senal('arc_acceso_sitio', 'archivo', 15, 'media', 'Es un acceso directo a un sitio. Fijate bien la dirección antes de abrirlo.'))
    return { senales: [...senales, ...deOrdenes(texto)], enlaces: /^https?:/i.test(destino) ? [destino] : direccionesEn(texto) }
  } else {
    const directo = /^(?:hta|vbs|vbe|jse|wsf|wsh|scf|bat|cmd|ps1|scr|pif)$/.test(extension)
    if (contexto === 'proyecto') return { senales: deOrdenes(texto, { cuentan: new Set(['defensas', 'roba', 'bot']) }), enlaces: [] }
    if (llega || directo) senales.push(senal('arc_script', 'archivo', llega ? 58 : 40, 'fuerte', 'Es una lista de órdenes que tu computadora ejecuta al abrirlo. Nadie manda una factura o una foto así.'))
    else senales.push(senal('arc_script', 'archivo', 10, 'media', 'Es código: abierto con el programa que no es, puede ejecutar órdenes en tu computadora.'))
  }
  return { senales: [...senales, ...deOrdenes(texto)], enlaces: direccionesEn(texto), ilegible: !binario && bytes.length > LARGO_DE_ORDENES }
}

function verDisco({ bytes, tipo, llega, nivel, cuenta }) {
  const senales = [
    llega
      ? senal('arc_disco', 'archivo', 58, 'fuerte', 'Es una imagen de disco: se abre como un pendrive y adentro puede traer programas. Nadie manda documentos así.')
      : senal('arc_disco', 'archivo', 30, 'media', 'Es una imagen de disco: se abre como un pendrive y adentro puede traer programas.'),
  ]
  if (tipo.id !== 'iso') return { senales, sinMirar: true }
  const { entradas, incompleto } = leerDisco(bytes)
  const adentro = verAdentro(entradas.map((entrada) => conSuParte(bytes, entrada)), nivel, cuenta)
  return { senales: [...senales, ...adentro.senales], enlaces: adentro.enlaces, adentro: adentro.lista, sinMirar: adentro.sinMirar || incompleto }
}

const DE_PROYECTO = /(?:^|\/)(?:package\.json|manifest\.json|readme(?:\.\w+)?|index\.html?|\.gitignore|requirements\.txt|pyproject\.toml|pom\.xml|composer\.json|\w+\.css)$/i

function conSuParte(bytes, entrada) {
  const { desde, tamano } = entrada
  const sacar = (limite) => ({ datos: bytes.subarray(desde, desde + Math.min(tamano, limite)), completo: tamano <= limite && desde + tamano <= bytes.length })
  return { ...entrada, sinComprimir: true, sacar }
}

function sacarCon(cuenta, entrada, tipo) {
  if (!entrada.sacar || performance.now() > cuenta.hasta) return null
  if (SIN_SORPRESAS.has(tipo?.clase)) {
    const comienzo = entrada.sacar(COMIENZO)
    if (!comienzo || SIN_SORPRESAS.has(tipoReal(comienzo.datos, entrada.nombre).clase)) return comienzo && { ...comienzo, completo: true }
  }
  const queda = entrada.sinComprimir ? Infinity : PESO_ABIERTO - cuenta.peso
  return queda > 0 ? entrada.sacar(queda) : null
}

function abrirEntrada(entrada, { contexto, nivel, cuenta }) {
  const esperado = tipoPorExtension(entrada.nombre)
  const abierto = nivel < LIMITE_NIVELES ? sacarCon(cuenta, entrada, esperado) : null
  if (!abierto) return { tipo: esperado, nivel: SE_EJECUTAN.has(esperado?.clase) ? 'rojo' : 'gris', senales: [], enlaces: [] }
  const { datos, completo } = abierto
  if (!entrada.sinComprimir) cuenta.peso += datos.length
  const { tipo, nivel: color, senales, enlaces } = inspeccionarArchivo({ nombre: entrada.nombre, bytes: datos }, { contexto, nivel: nivel + 1, cuenta })
  return { tipo, nivel: color === 'verde' && !completo ? 'gris' : color, senales, enlaces }
}

function verAdentro(entradas, nivel, cuenta) {
  const enlaces = []
  const utiles = entradas.filter((entrada) => !/\/$/.test(entrada.nombre) && !/(?:^|\/)(?:__MACOSX\/|\.DS_Store|Thumbs\.db)/i.test(entrada.nombre))
  const porRiesgo = utiles.map((entrada) => ({ entrada, riesgo: riesgoDelNombre(entrada.nombre) })).sort((a, b) => b.riesgo - a.riesgo)
  const contexto = utiles.length > 3 && utiles.some((entrada) => DE_PROYECTO.test(entrada.nombre)) ? 'proyecto' : 'adentro'
  const lista = porRiesgo.slice(0, LIMITE_ADENTRO).map(({ entrada }) => {
    const { enlaces: suyos, ...leido } = abrirEntrada(entrada, { contexto, nivel, cuenta })
    enlaces.push(...suyos)
    return { nombre: nombreLegible(entrada.nombre.split('/').pop()), tamano: entrada.tamano, ...leido }
  })
  return {
    senales: senalesDeAdentro(lista),
    enlaces: [...sumarDirecciones(new Set(), enlaces)],
    lista: lista.map(paraMostrar),
    sinMirar: lista.some((uno) => uno.nivel === 'gris') || porRiesgo[LIMITE_ADENTRO]?.riesgo > 0,
  }
}

const paraMostrar = ({ nombre, tamano, nivel, tipo }) => ({ nombre, tamano, nivel, tipo })

function senalesDeAdentro(lista) {
  const senales = []
  const peor = lista.find((uno) => uno.nivel === 'rojo')
  const dudoso = lista.find((uno) => uno.nivel === 'amarillo')
  if (peor) {
    senales.push(senal('arc_adentro_malo', 'arc_adentro', 62, 'fuerte', `Adentro viene ${peor.tipo?.nombre ?? 'un archivo'} (${peor.nombre}) que puede hacerle daño a tu equipo.`))
    const causa = peor.senales.find((una) => una.fuerza === 'fuerte' && !['archivo', 'arc_adentro'].includes(una.grupo))
    if (causa) senales.push({ ...causa, peso: 0 })
  } else if (dudoso) {
    senales.push(senal('arc_adentro_dudoso', 'arc_adentro', 28, 'media', `Adentro viene ${dudoso.tipo?.nombre ?? 'un archivo'} (${dudoso.nombre}) que conviene no abrir si no lo esperabas.`))
    if (dudoso.senales[0]) senales.push({ ...dudoso.senales[0], peso: 0 })
  }
  return senales
}

function verDocumento(leer) {
  return ({ bytes, zip, tipo, nivel, cuenta }) => {
    const leido = leer({ bytes, zip, tipo })
    const abiertos = leido.adentro.map(({ nombre, bytes: datos }) => ({
      nombre: nombreLegible(nombre),
      tamano: datos.length,
      ...abrirEntrada({ nombre, sinComprimir: true, sacar: () => ({ datos, completo: true }) }, { contexto: 'adentro', nivel, cuenta }),
    }))
    const raros = abiertos.filter((uno) => uno.nivel !== 'verde')
    return {
      ...leido,
      senales: [...leido.senales, ...senalesDeAdentro(raros)],
      enlaces: [...[leido.enlaces, ...abiertos.map((uno) => uno.enlaces)].reduce(sumarDirecciones, new Set())],
      adentro: raros.map(paraMostrar),
      sinMirar: raros.some((uno) => uno.nivel === 'gris'),
    }
  }
}

function riesgoDelNombre(nombre) {
  const tipo = tipoPorExtension(nombre)
  if (!tipo) return 1
  if (SE_EJECUTAN.has(tipo.clase)) return 3
  return ['pagina', 'documento', 'comprimido', 'pdf', 'correo'].includes(tipo.clase) ? 2 : 0
}

const PREGUNTA_ANTES = 'Si no lo esperabas, preguntale a quien te lo mandó por otro medio antes de abrirlo.'

export function notaDeLoQueFalto({ adentro = [], ilegible = false, sinMirar = false }) {
  const cerrado = adentro.find((uno) => uno.nivel === 'gris')
  if (cerrado) return { id: 'arc_cerrado', texto: `Adentro viene ${cerrado.tipo?.nombre ?? 'un archivo'} (${cerrado.nombre}) que no pudimos mirar. ${PREGUNTA_ANTES}` }
  if (ilegible) return { id: 'arc_ilegible', texto: `No pudimos leerlo entero: puede estar roto o armado para que no se pueda revisar. ${PREGUNTA_ANTES}` }
  if (!sinMirar) return null
  return { id: 'arc_cerrado', texto: `${adentro.length ? 'Trae demasiados archivos para mirarlos todos.' : 'No se puede mirar adentro sin abrirlo.'} ${PREGUNTA_ANTES}` }
}

const CON_CLAVE = senal('arc_zip_cifrado', 'arc_cifrado', 25, 'media', 'Viene con contraseña, así que no podemos mirar adentro. Muchos virus se mandan así para que el antivirus no los vea.')

function verZip({ bytes, zip, nivel, cuenta }) {
  const senales = []
  const gigante = zip.total > 2_000_000_000 && zip.total > bytes.length * 100
  if (gigante) senales.push(senal('arc_bomba', 'arc_bomba', 55, 'fuerte', 'Está armado para ocupar muchísimo lugar al abrirlo y trabarte el equipo.'))
  const adentro = verAdentro(
    zip.entradas.map((entrada) => ({ ...entrada, sinComprimir: entrada.metodo === 0, sacar: entrada.cifrada || gigante ? null : (limite) => abrirDelZip(bytes, entrada, { limite }) })),
    nivel,
    cuenta,
  )
  if (zip.cifrado) senales.push(CON_CLAVE)
  return { senales: [...senales, ...adentro.senales], enlaces: adentro.enlaces, adentro: adentro.lista, sinMirar: zip.cifrado || adentro.sinMirar, ilegible: zip.incompleto }
}

function verRar({ bytes, nivel, cuenta }) {
  const { entradas, cifrado } = leerRar(bytes)
  const adentro = verAdentro(entradas, nivel, cuenta)
  return { senales: [...(cifrado ? [CON_CLAVE] : []), ...adentro.senales], enlaces: adentro.enlaces, adentro: adentro.lista, sinMirar: true }
}

function verGz({ bytes, nombre: afuera, nivel, cuenta }) {
  if (esTar(bytes)) return verTar(bytes, nivel, cuenta)
  const queda = PESO_ABIERTO - cuenta.peso
  const abierto = queda > 0 ? leerGzip(bytes, { limite: queda }) : null
  if (!abierto) return { senales: [], sinMirar: true }
  const { nombre, datos, completo } = abierto
  cuenta.peso += datos.length
  if (esTar(datos)) return verTar(datos, nivel, cuenta)
  const adentro = verAdentro([{ nombre: nombre || afuera.replace(/\.gz$/i, '') || 'archivo', tamano: datos.length, sinComprimir: true, sacar: () => ({ datos, completo }) }], nivel, cuenta)
  return { senales: adentro.senales, enlaces: adentro.enlaces, adentro: adentro.lista, sinMirar: adentro.sinMirar }
}

function verTar(bytes, nivel, cuenta) {
  const { entradas, incompleto } = leerTar(bytes)
  const adentro = verAdentro(entradas.map((entrada) => conSuParte(bytes, entrada)), nivel, cuenta)
  return { senales: adentro.senales, enlaces: adentro.enlaces, adentro: adentro.lista, sinMirar: adentro.sinMirar, ilegible: incompleto }
}

const PAGINA_SUELTA = senal('arc_pagina', 'archivo', 25, 'media', 'Es una página web mandada como archivo. Se abre en tu navegador y puede copiar la de tu banco o la de tu correo.')

function verPagina({ bytes, llega, contexto }) {
  const texto = textoDeBytes(bytes)
  if (/<\?mso-application|<pkg:package|<w:worddocument|<workbook[^>]*office:spreadsheet/i.test(texto.slice(0, 4000))) return leerXmlDeOffice(texto)
  const leida = leerPagina(texto)
  const base = llega && contexto !== 'proyecto' ? [PAGINA_SUELTA] : []
  return { ...leida, senales: [...base, ...leida.senales] }
}

function verPaginaGuardada({ bytes, llega }) {
  const { partes, ...leida } = leerPaginaGuardada(bytes)
  return { ...leida, senales: [...(llega ? [PAGINA_SUELTA] : []), ...senalesDeProyecto(partes), ...leida.senales] }
}

function verPdf({ bytes, nivel, cuenta }) {
  const datos = leerEstructura(bytes)
  const { senales, adjuntos } = senalesDeEstructura(datos, ({ nombre, bytes: suyos }) =>
    abrirEntrada({ nombre, tamano: suyos?.length, sinComprimir: true, sacar: suyos && (() => ({ datos: suyos, completo: true })) }, { contexto: 'adentro', nivel, cuenta }),
  )
  return { senales, enlaces: [...datos.automaticos, ...datos.enlaces], adentro: adjuntos, estructura: datos, cifrado: datos.cifrado, ilegible: !datos.objetos || datos.incompleto }
}

function verTexto({ bytes, tipo }) {
  const crudo = textoDeBytes(bytes.subarray(0, LARGO_DEL_TEXTO))
  if (/<\?mso-application|<pkg:package|<w:worddocument/i.test(crudo.slice(0, 4000))) return leerXmlDeOffice(crudo)
  if (/<office:document[\s>]/.test(crudo.slice(0, 4000))) return leerLibrePlano(crudo)
  const senales = []
  if (tipo.id === 'csv' && /(?:^|[\n,;\t"])[=+@-][^\n]{0,60}(?:cmd|powershell|mshta|dde|webservice|hyperlink)[^\n]{0,80}[|(!]/i.test(crudo)) {
    senales.push(senal('arc_formula', 'arc_dde', 55, 'fuerte', 'Trae una fórmula que ejecuta órdenes en tu computadora al abrirlo con Excel.'))
  }
  const { texto, enlaces, esMensaje } = leerTextoDeArchivo(crudo, tipo.id)
  return { senales, texto: texto.slice(0, 20_000), enlaces: [...sumarDirecciones(new Set(), enlaces)], esMensaje, ilegible: bytes.length > LARGO_DEL_TEXTO }
}

const POR_TIPO = {
  apk: verApk,
  docx: verDocumento(({ bytes, zip, tipo }) => leerDocumentoZip(bytes, zip, tipo.id)),
  xlsx: verDocumento(({ bytes, zip, tipo }) => leerDocumentoZip(bytes, zip, tipo.id)),
  pptx: verDocumento(({ bytes, zip, tipo }) => leerDocumentoZip(bytes, zip, tipo.id)),
  odt: verDocumento(({ bytes, zip }) => leerDocumentoLibre(bytes, zip)),
  epub: verDocumento(({ bytes, zip }) => leerLibro(bytes, zip)),
  doc: verDocumento(({ bytes }) => leerDocumentoOle(bytes)),
  xls: verDocumento(({ bytes }) => leerDocumentoOle(bytes)),
  ppt: verDocumento(({ bytes }) => leerDocumentoOle(bytes)),
  ole: verDocumento(({ bytes }) => leerDocumentoOle(bytes)),
  rtf: verDocumento(({ bytes }) => leerRtf(bytes)),
  onenote: verDocumento(({ bytes }) => leerOneNote(bytes)),
  html: verPagina,
  mht: verPaginaGuardada,
  svg: ({ bytes }) => leerSvg(textoDeBytes(bytes)),
  zip: verZip,
  rar: verRar,
  gz: verGz,
  pdf: verPdf,
  sietez: () => ({ senales: [], sinMirar: true }),
  cab: () => ({ senales: [], sinMirar: true }),
  ace: () => ({ senales: [senal('arc_ace', 'archivo', 45, 'fuerte', 'Es un comprimido de un tipo viejo que hoy casi solo se usa para mandar virus.')], sinMirar: true }),
}
const POR_CLASE = { programa: verPrograma, orden: verOrden, disco: verDisco, texto: verTexto, correo: () => ({ senales: [], ilegible: true }) }
const CON_ZIP = new Set(['zip', 'apk', 'docx', 'xlsx', 'pptx', 'jar', 'odt', 'epub', 'ipa', 'msix'])

function delNombre(nombre, tipo, llega) {
  const senales = []
  const trucos = trucosDelNombre(nombre)
  const extension = extensionDe(nombre)
  const esperado = tipoPorExtension(nombre)
  if (trucos.alReves) senales.push(senal('arc_al_reves', 'arc_nombre', 58, 'fuerte', 'El nombre trae un signo invisible que da vuelta las letras para esconder qué archivo es.'))
  if (trucos.dobleExtension) senales.push(senal('arc_doble_extension', 'arc_nombre', 58, 'fuerte', `El nombre aparenta ser otra cosa, pero la terminación de verdad es .${extension}.`))
  else if (trucos.espacios) senales.push(senal('arc_espacios', 'arc_nombre', 45, 'fuerte', `El nombre tiene muchos espacios para que no veas que termina en .${extension}.`))
  if (SE_EJECUTAN.has(esperado?.clase) && ['texto', 'otro', 'vacio'].includes(tipo.id)) {
    if (esperado.id === 'apk') senales.push(senal('arc_apk', 'archivo', 55, 'fuerte', MOTIVO_APK_ARCHIVO))
    else if (llega) senales.push(senal('arc_ejecutable_raro', 'arc_disfraz', 56, 'fuerte', `Se llama como ${esperado.nombre}. Nadie manda una factura o un comprobante así: no lo abras.`))
    else senales.push(senal('arc_ejecutable_raro', 'arc_disfraz', 30, 'media', `Se llama como ${esperado.nombre}, aunque por dentro no pudimos confirmarlo. No lo abras.`))
  } else if (noCoincide(esperado, tipo)) {
    const grave = SE_EJECUTAN.has(tipo.clase) && !SE_EJECUTAN.has(esperado.clase)
    const pagina = tipo.clase === 'pagina' && ['imagen', 'pdf', 'medio', 'documento'].includes(esperado.clase)
    if (grave) senales.push(senal('arc_no_coincide', 'arc_disfraz', 65, 'fuerte', `Dice ser ${esperado.nombre}, pero por dentro es ${tipo.nombre}.`))
    else if (pagina) senales.push(senal('arc_no_coincide', 'arc_disfraz', 40, 'fuerte', `Dice ser ${esperado.nombre}, pero por dentro es ${tipo.nombre}.`))
    else senales.push(senal('arc_no_coincide', 'arc_disfraz', 15, 'media', `Dice ser ${esperado.nombre}, pero por dentro es ${tipo.nombre}.`))
  }
  return { senales, esperado }
}

const NO_LE_ALCANZO = new Set(['RangeError', 'InternalError'])

function mirarCon(ver, datos) {
  try {
    return ver(datos)
  } catch (error) {
    if (!NO_LE_ALCANZO.has(error?.name)) throw error
    return { ilegible: true }
  }
}

export function inspeccionarArchivo({ nombre = '', bytes = null }, { contexto = 'suelto', nivel = 0, cuenta = nuevaCuenta() } = {}) {
  const llega = contexto !== 'suelto'
  const esperado = tipoPorExtension(nombre)
  const tipo = bytes ? tipoReal(bytes, nombre) : (esperado ?? { id: 'otro', nombre: 'un archivo', clase: 'otro' })
  const senales = [...delNombre(nombre, tipo, llega).senales]
  let leido = { senales: [], enlaces: [], texto: '' }

  if (bytes && bytes.length < 400 && new TextDecoder('windows-1252').decode(bytes).includes(EICAR)) {
    senales.unshift(senal('arc_eicar', 'archivo', 90, 'fuerte', 'Es EICAR, el archivo que se usa para probar si un antivirus funciona. No hace daño, y acá salió en rojo como corresponde.'))
  } else if (bytes) {
    const zip = CON_ZIP.has(tipo.id) ? leerZip(bytes) : null
    const ver = POR_TIPO[tipo.id] ?? POR_CLASE[tipo.clase]
    if (ver) leido = { ...leido, ...mirarCon(ver, { bytes, nombre, tipo, llega, contexto, nivel, zip, cuenta }) }
  } else if (tipo.id === 'apk') senales.push(senal('arc_apk', 'archivo', 55, 'fuerte', MOTIVO_APK_ARCHIVO))
  else if (tipo.clase === 'programa') senales.push(...verPrograma({ bytes: new Uint8Array(), tipo: { ...tipo, id: 'otro' }, llega }).senales)
  else if (SE_EJECUTAN.has(tipo.clase)) senales.push(senal('arc_peligroso', 'archivo', llega ? 58 : 40, 'fuerte', `Es ${tipo.nombre}, un tipo de archivo que puede ejecutar cosas en tu equipo.`))
  else if (tipo.clase === 'pagina' && llega) senales.push(PAGINA_SUELTA)
  else if (['docm', 'xlsm', 'pptm', 'dotm', 'xlam', 'xlsb', 'xltm'].includes(extensionDe(nombre))) senales.push(senal('arc_macros', 'arc_macros', 25, 'media', 'Es un documento que puede traer macros, que son programas. No toques «Habilitar contenido» si no lo esperabas.'))

  const todas = sinRepetir([...senales, ...leido.senales]).map((una) => nuevaSenal(una))
  const puntos = todas.reduce((total, una) => total + una.puntos, 0)
  const puntuacion = puntajeFinal(puntos, todas)
  const sinMirar = Boolean(leido.sinMirar || leido.cifrado || leido.ilegible || (!bytes && llega))
  return {
    nombre: nombreLegible(nombre),
    tamano: bytes?.length ?? null,
    tipo,
    esperado,
    senales: todas,
    puntuacion,
    sinMirar,
    ilegible: Boolean(leido.ilegible),
    nivel: nivelPorPuntaje(puntuacion, sinMirar),
    enlaces: leido.enlaces ?? [],
    texto: leido.texto ?? '',
    esMensaje: Boolean(leido.esMensaje),
    adentro: leido.adentro ?? [],
    app: leido.app ?? null,
    estructura: leido.estructura ?? null,
  }
}
