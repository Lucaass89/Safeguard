import { analizar } from './analisis.js'
import { analizarArchivoLeido, huellaDe, leerArchivo } from './analisisArchivo.js'
import { analizarCorreoLeido, remitenteParaConsultar } from './analisisCorreo.js'
import { abrirPaginas, analizarPdfLeido, pdfComoAdjunto } from './analisisPdf.js'
import { analizarWhatsapp } from './analisisWhatsapp.js'
import { leerCorreo } from './correoMime.js'
import { leerMsg } from './correoOutlook.js'
import { nombresParaBuscar } from './enlace.js'
import { codigosDeFoto, codigosDeImagenes } from './imagenesConQr.js'
import { inspeccionarArchivo } from './inspeccionArchivo.js'
import { relojVisible } from './paginasPdf.js'
import { tipoReal } from './tipoArchivo.js'
import { enlacesParaAbrir } from './variosEnlaces.js'

const PDF_ABIERTOS = 20
const PDF_JUNTOS = 3

export function urlParaRevisar(local) {
  return local.demasiadoLarga ? null : local.url
}

const sitioDelEnlace = (enlace) => enlace.host || enlace.dominio

function plan(releer, { sitiosDe = () => [], remitenteDe = () => null } = {}) {
  const local = releer()
  if (!local) return null
  const { abren } = enlacesParaAbrir(local.enlaces)
  const nombres = nombresParaBuscar([...sitiosDe(local), ...local.enlaces.map(sitioDelEnlace)])
  return { local, url: abren[0]?.url ?? null, nombres, remitente: remitenteDe(abren), releer }
}

export function prepararEnlace(entrada) {
  const local = analizar(entrada)
  return local ? { local, url: urlParaRevisar(local), nombres: nombresParaBuscar([sitioDelEnlace(local)]), remitente: null, releer: null } : null
}

export function prepararMensaje(texto) {
  return plan((abierto = null) => analizarWhatsapp(texto, { abierto }))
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
    sitiosDe: (local) => [local.dominio],
    remitenteDe: (abren) => remitenteParaConsultar(correo, abren),
  })
}

export async function prepararArchivo(archivo, { leerImagen = undefined, abrirPdf = abrirPaginas } = {}) {
  const datos = await leerArchivo(archivo)
  if (datos.tipo.id === 'pdf' && datos.entero) {
    const leido = await abrirPdf(datos.bytes)
    const inspeccion = inspeccionarArchivo(datos)
    return plan((abierto = null) => analizarPdfLeido({ ...datos, leido, inspeccion }, { abierto }))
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
  const inspeccion = inspeccionarArchivo(datos)
  return plan((abierto = null) => analizarArchivoLeido({ ...datos, huella, codigos, inspeccion }, { abierto }))
}
