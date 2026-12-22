import { analizar } from './analisis.js'
import { analizarArchivoLeido, huellaDe, leerArchivo } from './analisisArchivo.js'
import { ADJUNTOS_LEIDOS, analizarCorreoLeido, remitenteParaConsultar } from './analisisCorreo.js'
import { abrirPaginas, analizarPdfLeido, pdfComoAdjunto } from './analisisPdf.js'
import { analizarWhatsapp } from './analisisWhatsapp.js'
import { leerCorreo } from './correoMime.js'
import { leerMsg } from './correoOutlook.js'
import { codigosDeImagenes } from './imagenesConQr.js'
import { tipoReal } from './tipoArchivo.js'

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
  return Promise.all(
    correo.adjuntos.slice(0, ADJUNTOS_LEIDOS).map(async (parte) => {
      const bytes = parte.bytes
      if (!bytes?.length || tipoReal(bytes, parte.nombre).id !== 'pdf') return null
      return pdfComoAdjunto(analizarPdfLeido({ nombre: parte.nombre, bytes, leido: await abrirPdf(bytes) }, { contexto: 'correo' }))
    }),
  )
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
    datos.tipo.clase === 'imagen' ? codigosDeImagenes([{ bytes: datos.bytes, tipo: archivo.type }], leerImagen) : [],
  ])
  return plan((abierto = null) => analizarArchivoLeido({ ...datos, huella, codigos }, { abierto }))
}
