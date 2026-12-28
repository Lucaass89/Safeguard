import { dominioBase, dominioEsMarca, esDominioOficial } from './analisis.js'
import { armarResultado } from './armarResultado.js'
import { leerCorreo } from './correoMime.js'
import { leerMsg } from './correoOutlook.js'
import { sacarEnvoltorio } from './envoltorios.js'
import { leerHtml } from './htmlCorreo.js'
import { inspeccionarArchivo, nuevaCuenta } from './inspeccionArchivo.js'
import { analizarDireccion, leerMensaje, NOTA_DEMASIADOS } from './lecturaMensaje.js'
import { marcaOficialDe } from './marcas.js'
import { nuevaSenal, PUNTAJE } from './puntaje.js'
import { codigoPeligroso } from './qrContenido.js'
import { esCuentaPersonal, esRemitenteOficial, leerRemitente } from './remitente.js'
import { telefonosEn } from './telefonos.js'

export const MOTIVO_APK_CORREO =
  'Te manda una app para instalar (.apk). Un banco, un organismo o una empresa no te manda apps por correo: no la instales.'

const DE_ENVIOS =
  /(?:^|\.)(?:sendgrid\.net|list-manage\.com|mailchi\.mp|mailchimp\.com|mandrillapp\.com|hubspot(?:email)?\.(?:com|net)|hs-sites\.com|hubspotlinks\.com|exct\.net|sfmc-content\.com|awstrack\.me|mailgun\.(?:org|net|com)|mjt\.lu|sendib(?:t\d|m\d)?\.com|brevo\.com|klclick\d?\.com|klaviyomail\.com|fromdoppler\.com|dopplerrelay\.com|embluemail\.com|embluejet\.com|icommarketing\.com|envialosimple\.com|rs6\.net|constantcontact\.com|createsend\d?\.com|cmail\d*\.com|activehosted\.com|acemlna\w\.com|pstmrk\.it|mlsend\d?\.com|mlsnd\.com|intercom-(?:mail|clicks)\.com|customeriomail\.com|substack\.com|sparkpostmail\w*\.com|emlnk\d?\.com|perfit\.cc|mailup\.com|zendesk\.com)$/i

const PIE =
  /(?:^|\n)[^\n]{0,60}(?:este (?:mensaje|correo|e-?mail)[^\n]{0,60}(?:confidencial|privad|exclusiv|automatic|autom[aá]tic)|la informaci[oó]n contenida en este|this (?:e-?mail|message)[^\n]{0,80}(?:confidential|intended|privileged)|(?:si )?(?:no (?:quer[eé]s|quiere|deseas?|desea) (?:recibir|seguir)|para (?:darte|darse|dejar) de (?:baja|recibir))|darme de baja|unsubscribe|cancelar (?:la )?suscripci[oó]n|recib[ií]s? este (?:correo|mail|mensaje) porque|antes de imprimir|de conformidad con la ley (?:n[°º.]* ?)?25\.?326)/gi

const CARGO_Y_LLAMADA =
  /(?:cargo|compra|cobro|d[eé]bito|suscripci[oó]n|renovaci[oó]n|pago|factura|invoice|charged?|payment|subscription|order)[\s\S]{0,500}(?:no (?:reconoc|autoriz|realiz|fuiste|hiciste|ped)|desconoc|cancelar|anular|reembolso|did ?n[o']t|not (?:you|authori[sz]e)|cancel|refund)[\s\S]{0,260}(?:llam[aáeé]|comunic|marc[aá]|call|contact|dial)/i

const CLAVE_DEL_ARCHIVO = /(?:contrase[nñ]a|clave|password|pass|pin)(?: (?:del|para (?:abrir )?el|de el) (?:archivo|adjunto|zip|rar|documento|comprobante|pdf))?\s*(?:(?:es|is)\s*[:=]?|[:=])\s*["'«]?[^\s"'»]{3,24}/i

const HACE_ESCANEAR = /(?:escane|scan)[\s\S]{0,60}(?:qr|c[oó]digo|code)|(?:qr|c[oó]digo|code)[\s\S]{0,60}(?:c[aá]mara|celular|tel[eé]fono|phone|camera)/i

const SIN_ACCION = /baja|unsubscribe|preferenc|privacidad|t[eé]rminos/i
const DE_BAJA = /\bde baja\b|un-?subscri|desuscri|opt-?out|cancelar (?:la |mi |tu |su )?suscripci|dejar de recibir|no (?:quiero|deseo) recibir/i
const BAJA_EN_LA_DIRECCION = /un-?subscri|desuscri|opt-?out|(?:dar|darse|dame|solicitar)-?(?:de-?)?baja/i
const PASOS_DE_ACCION = /ingres|entr[aá]|acced|verific|confirm|actualiz|pag|descarg|ver |abr|revis|valid|log ?in|sign ?in|verify|update|download|view|open|click|continu|activ|reclam|cobr|segu/i

const senal = (id, grupo, peso, fuerza, texto) => ({ id, grupo, peso, fuerza, texto })
const DIRECCION_ESCRITA = /^(?:https?:\/\/)?((?:[\p{L}\p{N}](?:[\p{L}\p{N}-]*[\p{L}\p{N}])?\.)+[\p{L}]{2,24})(?::\d+)?(?:[/?#]\S*)?$/iu

function direccionEscrita(texto) {
  return String(texto ?? '').trim().match(DIRECCION_ESCRITA)?.[1]?.toLowerCase().replace(/^www\./, '') ?? null
}

function hostDe(direccion) {
  try {
    return new URL(direccion).hostname.toLowerCase().replace(/^www\./, '')
  } catch {
    return null
  }
}

function deLaMismaMarca(uno, otro) {
  const marca = marcaOficialDe(dominioBase(uno))
  return Boolean(marca && dominioEsMarca(dominioBase(otro), marca.id))
}

export function enlacesQueMienten(enlaces, { dominio = '', verificado = false } = {}) {
  const hallados = []
  for (const enlace of enlaces) {
    if (!/^https?:/i.test(enlace.href)) continue
    const visible = direccionEscrita(enlace.texto)
    const real = hostDe(sacarEnvoltorio(enlace.href))
    if (!visible || !real || dominioBase(visible) === dominioBase(real) || deLaMismaMarca(visible, real)) continue
    if (verificado && dominioBase(real) === dominioBase(dominio) && !esDominioOficial(dominioBase(visible))) continue
    hallados.push({ ...enlace, visible, real, deEnvios: DE_ENVIOS.test(real) })
  }
  return hallados
}

function largoSinPie(texto) {
  let corte = texto.length
  for (const hallado of texto.matchAll(PIE)) {
    if (hallado.index > texto.length * 0.35 || texto.length - hallado.index < 1500) {
      corte = hallado.index
      break
    }
  }
  return corte
}

function palabrasPartidas(piezas) {
  let previa = null
  let escondido = false
  let veces = 0
  for (const pieza of piezas) {
    if (pieza.tipo !== 'texto') continue
    if (!('desde' in pieza)) {
      if (!pieza.vacia && pieza.texto.trim()) escondido = true
      continue
    }
    if (previa && escondido && previa.hasta === pieza.desde && /[\p{L}\p{N}]$/u.test(previa.limpio) && /^[\p{L}\p{N}]/u.test(pieza.limpio)) veces += 1
    previa = pieza
    escondido = false
  }
  return veces
}

function delCuerpo(lectura, correo, { oficial, verificado }) {
  const senales = []
  const mentirosos = enlacesQueMienten(lectura.enlaces, { dominio: correo.de[0]?.dominio, verificado })
  for (const enlace of mentirosos.filter((uno) => !uno.deEnvios).slice(0, 2)) {
    senales.push(senal('cor_enlace_mentiroso', 'cor_enlace', esDominioOficial(dominioBase(enlace.visible)) ? 58 : 45, 'fuerte', `El texto muestra ${enlace.visible}, pero el enlace va a ${enlace.real}.`))
  }
  if (!senales.length && !oficial && mentirosos.some((uno) => esDominioOficial(dominioBase(uno.visible)))) {
    senales.push(senal('cor_enlace_mentiroso', 'cor_enlace', 14, 'debil', `El texto muestra ${mentirosos[0].visible}, pero el enlace pasa antes por ${mentirosos[0].real}, un servicio de envíos.`))
  }

  const pide = lectura.campos.filter((campo) => !campo.oculto)
  const clave = pide.some((campo) => campo.tipo === 'password' || /pass|clave|contrase/.test(campo.nombre))
  const tarjeta = pide.some((campo) => /cvv|cvc|tarjeta|card.?num|cc-(?:number|csc|exp)/.test(campo.nombre))
  if (clave || tarjeta) {
    senales.push(senal('cor_formulario_clave', 'cor_formulario', 60, 'fuerte', `Tiene un formulario adentro del correo que pide ${clave ? 'tu clave' : 'los datos de tu tarjeta'}. Ninguna empresa lo hace así.`))
  } else if (pide.length && lectura.formularios.length && !oficial) {
    const deGoogle = lectura.formularios.every((formulario) => /^https:\/\/docs\.google\.com\//.test(formulario.accion))
    senales.push(senal('cor_formulario', 'cor_formulario', deGoogle ? 8 : 20, deGoogle ? 'debil' : 'media', 'Te hace completar un formulario adentro del correo.'))
  }
  if (lectura.refresco) senales.push(senal('cor_salta', 'cor_codigo', 40, 'fuerte', 'Trae una orden para mandarte solo a otro sitio.'))
  else if (lectura.scripts) senales.push(senal('cor_codigo', 'cor_codigo', 14, 'debil', 'Trae código adentro. Un correo común no lo lleva.'))

  const escondido = lectura.oculto.replace(/[^\p{L}]/gu, '')
  if (palabrasPartidas(lectura.piezas) >= 3) senales.push(senal('cor_letras_ocultas', 'cor_oculto', 32, 'media', 'Tiene letras escondidas en el medio de las palabras para que los filtros no lo lean.'))
  else if (escondido.length > 700 && !verificado) senales.push(senal('cor_texto_oculto', 'cor_oculto', 12, 'debil', 'Trae mucho texto escondido que no se ve. Suele servir para confundir a los filtros.'))

  const letras = lectura.texto.replace(/[^\p{L}]/gu, '').length
  if (letras < 40 && lectura.imagenes.some((imagen) => imagen.enlace && !imagen.oculta) && !verificado) {
    senales.push(senal('cor_solo_imagen', 'cor_imagen', 15, 'debil', 'Es casi todo una imagen con un enlace, así no se puede leer lo que dice.'))
  }
  return { senales, mentirosos }
}

export const ADJUNTOS_LEIDOS = 60

function correoAdentro(parte, archivo, nivel, cuenta) {
  const correo = archivo.tipo.id === 'msg' ? leerMsg(parte.bytes) : leerCorreo(parte.bytes)
  const leido = correo ? analizarCorreoLeido(correo, { nivel: nivel + 1, cuenta }) : null
  if (!leido) return archivo
  if (leido.puntuacion < PUNTAJE.umbrales.precaucion) return { ...archivo, sinMirar: leido.nivel === 'gris', nivel: leido.nivel }
  const rojo = leido.nivel === 'rojo'
  const [motivo] = leido.motivos
  const senales = [nuevaSenal(senal('cor_adentro', 'archivo', rojo ? 60 : 28, rojo ? 'fuerte' : 'media', `Trae otro correo adentro que ${rojo ? 'parece un engaño' : 'tiene algo raro'}. ${motivo ?? ''}`.trim()))]
  return { ...archivo, senales, puntuacion: senales[0].puntos, nivel: leido.nivel }
}

function leerAdjunto(parte, nivel, cuenta) {
  const archivo = inspeccionarArchivo({ nombre: parte.nombre, bytes: parte.bytes }, { contexto: 'correo', cuenta })
  return archivo.tipo.clase === 'correo' && parte.bytes?.length && nivel < 2 ? correoAdentro(parte, archivo, nivel, cuenta) : archivo
}

const MUY_LARGO = { id: 'cor_muy_largo', texto: 'Es tan largo que no lo pudimos leer entero.' }
const PREGUNTA_ANTES = 'Si no lo esperabas, preguntale a quien te lo mandó por otro medio antes de abrirlo.'

function notaDelAdjunto(adjuntos, cuantos) {
  const cerrado = adjuntos.find((adjunto) => adjunto.sinMirar && adjunto.puntuacion < PUNTAJE.umbrales.precaucion)
  if (cerrado?.tamano === null) return [{ id: 'cor_adjunto_cerrado', texto: `El adjunto «${cerrado.nombre}» no vino completo, así que no lo pudimos revisar. Si lo tenés, subilo aparte sin abrirlo.` }]
  if (cerrado) return [{ id: 'cor_adjunto_cerrado', texto: `No pudimos mirar adentro del adjunto «${cerrado.nombre}». ${PREGUNTA_ANTES}` }]
  return cuantos > adjuntos.length ? [{ id: 'cor_adjunto_cerrado', texto: 'Trae demasiados adjuntos para mirarlos todos. No abras los que no esperabas.' }] : []
}

function adjuntosLeidos(correo, leidos, nivel, cuenta) {
  return correo.adjuntos.slice(0, ADJUNTOS_LEIDOS).map((parte, indice) => {
    const leido = leidos?.[indice] ?? leerAdjunto(parte, nivel, cuenta)
    if (leidos) leidos[indice] = leido
    return leido
  })
}

function deLosAdjuntos(correo, leidos, texto, nivel, cuenta) {
  const adjuntos = adjuntosLeidos(correo, leidos, nivel, cuenta)
  const senales = []
  const enlaces = []
  const peores = [...adjuntos].sort((a, b) => b.puntuacion - a.puntuacion)
  const esDeApp = (adjunto) => adjunto.senales.some((una) => una.id === 'arc_apk')
  const conApk = peores.some(esDeApp)
  if (conApk) senales.push(senal('cor_apk', 'archivo', 60, 'fuerte', MOTIVO_APK_CORREO))
  const [peor] = peores
  if (peor?.puntuacion > 0 && !esDeApp(peor)) {
    const propias = peor.senales.filter((una) => una.puntos > 0)
    senales.push(...propias.map(({ id, grupo, peso, fuerza, texto: motivo }, indice) => ({ id, grupo, peso, fuerza, texto: indice ? motivo : `Adjunto «${peor.nombre}»: ${motivo.charAt(0).toLowerCase()}${motivo.slice(1)}` })))
  }
  const cerrado = adjuntos.find((adjunto) => adjunto.senales.some((una) => una.id === 'arc_zip_cifrado'))
  if (cerrado && CLAVE_DEL_ARCHIVO.test(texto)) {
    senales.push(senal('cor_clave_del_archivo', 'cor_cifrado', 40, 'fuerte', 'Manda un archivo cerrado y la contraseña en el mismo correo. Es el truco para que el antivirus no pueda mirarlo.'))
  }
  for (const adjunto of adjuntos) for (const enlace of adjunto.enlaces) enlaces.push(enlace)
  const notas = notaDelAdjunto(adjuntos, correo.adjuntos.length)
  return { adjuntos, senales, enlaces, notas, sinMirar: notas.length > 0 || adjuntos.some((adjunto) => adjunto.sinMirar) }
}

function deLosCodigos(codigos, texto) {
  const direcciones = codigos.map((codigo) => codigo.texto).filter((contenido) => /^https?:\/\//i.test(contenido))
  const ajenas = direcciones.filter((direccion) => {
    const leida = analizarDireccion(sacarEnvoltorio(direccion))
    return leida && !esDominioOficial(leida.dominio)
  })
  const peligroso = codigoPeligroso(codigos)
  if (peligroso) return { direcciones, senales: [senal('cor_qr_acceso', 'cor_qr', 60, 'fuerte', peligroso.texto)] }
  if (!ajenas.length) return { direcciones, senales: [] }
  return {
    direcciones,
    senales: [
      HACE_ESCANEAR.test(texto)
        ? senal('cor_qr', 'cor_qr', 45, 'fuerte', 'Te hace escanear un código QR para abrir un enlace. Se usa para que los filtros del correo no vean a dónde te lleva.')
        : senal('cor_qr', 'cor_qr', 25, 'media', 'Trae un código QR con un enlace adentro. No lo escanees si no esperabas este correo.'),
    ],
  }
}

function sinRepetidos(lista) {
  return [...new Set(lista.filter(Boolean))]
}

function enOrdenDeAccion({ enlaces, peor }, lectura, principal) {
  const conAccion = new Set()
  const comunes = new Set()
  const deBaja = new Set()
  for (const { href, texto } of lectura?.enlaces ?? []) {
    const url = analizarDireccion(sacarEnvoltorio(href))?.url
    if (DE_BAJA.test(texto) || BAJA_EN_LA_DIRECCION.test(href)) deBaja.add(url)
    else if (texto) comunes.add(url)
    if (PASOS_DE_ACCION.test(texto) && !SIN_ACCION.test(texto)) conAccion.add(url)
  }
  const primero = ({ url }) => (url === principal ? 0 : 1)
  const accion = ({ url, deBaja: ultimo }) => (ultimo ? 2 : conAccion.has(url) ? 0 : 1)
  const ordenados = enlaces
    .map((enlace) => (deBaja.has(enlace.url) && !comunes.has(enlace.url) ? { ...enlace, deBaja: true } : enlace))
    .sort((a, b) => primero(a) - primero(b) || b.puntuacion - a.puntuacion || accion(a) - accion(b))
  return { enlaces: ordenados, peor: ordenados.find((enlace) => enlace.url === peor?.url) ?? null }
}

export function analizarCorreoLeido(correo, { abierto = null, remitente = null, adjuntos: leidos = null, codigos = [], nivel = 0, cuenta = nuevaCuenta() } = {}) {
  const lectura = correo.html ? leerHtml(correo.html) : null
  const cuerpo = (lectura ? lectura.texto : correo.texto).trimEnd()
  if (!cuerpo.trim() && !correo.de.length && !correo.asunto && !correo.adjuntos.length) return null
  const inicio = correo.asunto ? `${correo.asunto}\n\n` : ''
  const fuente = `${inicio}${cuerpo.slice(0, largoSinPie(cuerpo))}`

  const quien = leerRemitente(correo, remitente)
  const adjuntos = deLosAdjuntos(correo, leidos, cuerpo, nivel, cuenta)
  const deQr = deLosCodigos(codigos, cuerpo)
  const visibles = (lectura?.enlaces ?? []).filter((enlace) => !enlace.oculto && /^https?:\/\//i.test(enlace.href)).map((enlace) => enlace.href)
  const direcciones = sinRepetidos([
    ...visibles,
    ...(lectura?.formularios ?? []).map((formulario) => formulario.accion).filter((accion) => /^https?:\/\//i.test(accion)),
    ...(lectura?.refresco ? [lectura.refresco] : []),
    ...deQr.direcciones,
    ...adjuntos.enlaces,
  ])
  const oficial = quien.oficial && quien.verificado
  const leido = leerMensaje(fuente, { abierto, direcciones, oficial, conHttp: false })
  const { senales: delHtml, mentirosos } = lectura ? delCuerpo(lectura, correo, { oficial, verificado: quien.verificado }) : { senales: [], mentirosos: [] }

  const propias = [...quien.senales, ...delHtml, ...deQr.senales, ...adjuntos.senales]
  if (!oficial && CARGO_Y_LLAMADA.test(fuente) && telefonosEn(fuente).length) {
    propias.push(senal('cor_llamada', 'cor_llamada', 28, 'media', 'Te avisa de un cobro y te hace llamar a un teléfono que viene en el correo. Buscá vos el número en el sitio oficial.'))
    if (esCuentaPersonal(correo.de[0]?.dominio)) propias.push(senal('cor_cobro_personal', 'cor_nombre', 30, 'media', `Un aviso de cobro no sale de una cuenta gratuita de ${correo.de[0].dominio}.`))
  }
  if (leido.traeApk && !propias.some((una) => una.id === 'cor_apk')) propias.push(senal('cor_apk', 'archivo', 60, 'fuerte', MOTIVO_APK_CORREO))

  const { enlaces, peor } = enOrdenDeAccion(leido, lectura, abierto?.de)
  const muyLargo = Boolean(correo.incompleto || lectura?.cortado)
  const de = correo.de[0] ?? null
  return armarResultado({
    propias,
    engano: leido.engano,
    extras: leido.extras,
    enlaces,
    peor,
    notas: [...quien.notas, ...adjuntos.notas, ...(leido.sobran ? [NOTA_DEMASIADOS] : []), ...(muyLargo ? [MUY_LARGO] : [])],
    sinMirar: adjuntos.sinMirar || leido.sobran || muyLargo,
    siNada: quien.verificado
      ? `El correo salió de verdad de ${de.dominio} y no encontramos un pedido de plata, de claves ni de datos.`
      : 'No encontramos un pedido de plata, de claves ni de datos, ni enlaces raros.',
    contenido: 'correo',
    pide: propias.some((una) => una.id === 'cor_formulario_clave') ? [/tarjeta/.test(propias.find((una) => una.id === 'cor_formulario_clave').texto) ? 'tarjeta' : 'clave'] : [],
    url: correo.asunto || 'Correo sin asunto',
    asunto: correo.asunto,
    dominio: de?.dominio || enlaces[0]?.dominio || 'remitente-desconocido',
    texto: fuente,
    correo: {
      de,
      para: correo.para[0] ?? null,
      responderA: correo.responderA ?? null,
      fecha: correo.fecha,
      asunto: correo.asunto,
      reenviado: correo.reenviado?.de ?? null,
      verificado: quien.verificado,
      oficial: quien.oficial,
      lectura,
      cuerpo,
      desfase: inicio.length,
      mentirosos,
      adjuntos: adjuntos.adjuntos.map(({ nombre, tamano, tipo, nivel }) => ({ nombre, tamano, tipo: tipo?.nombre ?? '', nivel })),
      imagenes: correo.imagenes,
    },
  })
}

export function analizarCorreo(entrada, opciones = {}) {
  const vacio = typeof entrada === 'string' ? !entrada.trim() : !entrada?.length
  if (vacio) return null
  return analizarCorreoLeido(leerCorreo(typeof entrada === 'string' ? entrada.trim() : entrada), opciones)
}

export function remitenteParaConsultar(correo, abiertos = []) {
  const dominio = (correo.reenviado?.de?.dominio ? correo.reenviado.de : correo.de[0])?.dominio
  if (!dominio || !dominio.includes('.') || esCuentaPersonal(dominio) || esRemitenteOficial(dominio)) return null
  if (abiertos.some((enlace) => dominioBase(enlace.host ?? '') === dominioBase(dominio))) return null
  return dominioBase(dominio)
}
