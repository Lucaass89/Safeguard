import { analizar } from './analisis.js'
import { analizarArchivoLeido, huellaDe, leerArchivo } from './analisisArchivo.js'
import { analizarCorreoLeido, remitenteParaConsultar } from './analisisCorreo.js'
import { abrirPaginas, analizarPdfLeido, pdfComoAdjunto } from './analisisPdf.js'
import { analizarWhatsapp } from './analisisWhatsapp.js'
import { leerCorreo } from './correoMime.js'
import { leerMsg } from './correoOutlook.js'
import { codigosDeFoto, codigosDeImagenes } from './imagenesConQr.js'
import { relojVisible } from './paginasPdf.js'
import { tipoReal } from './tipoArchivo.js'

const PDF_ABIERTOS = 20
const PDF_JUNTOS = 3

export function enlaceParaAbrir(enlaces) {
  return enlaces?.find((enlace) => !enlace.sinSitio && !enlace.demasiadoLarga) ?? null
}

export function urlParaRevisar(local) {
  return local.demasiadoLarga ? null : local.url
}

function plan(releer, { dominiosDe = () => [], remitenteDe = () => null } = {}) {
  const local = releer()
  if (!local) return null
  const peor = enlaceParaAbrir(local.enlaces)
  return { local, url: peor?.url ?? null, dominios: [...dominiosDe(local), peor?.dominio].filter(Boolean), remitente: remitenteDe(peor), releer }
}

export function prepararEnlace(entrada) {
  const local = analizar(entrada)
  return local ? { local, url: urlParaRevisar(local), dominios: [local.dominio], remitente: null, releer: null } : null
}

export function prepararMensaje(texto) {
  return plan((abierto = null) => analizarWhatsapp(texto, { abierto }), { dominiosDe: (local) => (local.dominio === 'whatsapp' ? [] : [local.dominio]) })
}

async function adjuntosDeCorreo(correo, abrirPdf) {
  const leidos = correo.adjuntos.slice(0, PDF_ABIERTOS).map(() => null)
  const faltan = [...leidos.keys()].filter((indice) => {
    const { bytes, nombre } = correo.adjuntos[indice]
    return bytes?.length && tipoReal(bytes, nombre).id === 'pdf'
  })
  if (!faltan.length) return leidos
  const reloj = relojVisible()
  const deAUno = async () => {
    while (faltan.length) {
      const indice = faltan.shift()
      const { bytes, nombre } = correo.adjuntos[indice]
      leidos[indice] = pdfComoAdjunto(analizarPdfLeido({ nombre, bytes, leido: await abrirPdf(bytes, { reloj }) }, { contexto: 'correo' }))
    }
  }
  await Promise.all(Array.from({ length: PDF_JUNTOS }, deAUno))
  reloj.soltar()
  return leidos
}

export async function prepararCorreo(entrada, { leerImagen = undefined, abrirPdf = abrirPaginas } = {}) {
  const vacio = typeof entrada === 'string' ? !entrada.trim() : !entrada
  if (vacio) return null
  const correo = entrada.partes ? entrada : leerCorreo(typeof entrada === 'string' ? entrada.trim() : entrada)
  const [codigos, adjuntos] = await Promise.all([codigosDeImagenes(correo.imagenes, leerImagen), adjuntosDeCorreo(correo, abrirPdf)])
  return plan((abierto = null, remitente = null) => analizarCorreoLeido(correo, { codigos, adjuntos, abierto, remitente }), {
    dominiosDe: (local) => [local.dominio],
    remitenteDe: (peor) => remitenteParaConsultar(correo, peor),
  })
}

export async function prepararArchivo(archivo, { leerImagen = undefined, abrirPdf = abrirPaginas } = {}) {
  const datos = await leerArchivo(archivo)
  if (datos.tipo.id === 'pdf' && datos.entero) {
    const leido = await abrirPdf(datos.bytes)
    return plan((abierto = null) => analizarPdfLeido({ ...datos, leido }, { abierto }))
  }
  if (datos.tipo.clase === 'correo' && datos.entero) {
    const correo = datos.tipo.id === 'msg' ? leerMsg(datos.bytes) : datos.bytes
    const preparado = correo ? await prepararCorreo(correo, { leerImagen, abrirPdf }) : null
    if (preparado) return preparado
  }
  const [huella, codigos] = await Promise.all([
    datos.entero ? huellaDe(datos.bytes) : null,
    datos.tipo.clase === 'imagen' && datos.entero ? codigosDeFoto({ bytes: datos.bytes, tipo: archivo.type }, leerImagen) : [],
  ])
  return plan((abierto = null) => analizarArchivoLeido({ ...datos, huella, codigos }, { abierto }))
}
