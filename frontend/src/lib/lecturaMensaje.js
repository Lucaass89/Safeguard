import { analizar, dominioEsMarca, esApk, esDominioOficial, esPaginaPropia, peorEnlace } from './analisis.js'
import { leerEngano, tipoDeEnlaces } from './engano.js'
import { destapar, enlacesDelTexto } from './enlacesTexto.js'
import { sacarEnvoltorio } from './envoltorios.js'
import { plataformaDe } from './marcas.js'
import { puestoValido } from './populares.js'
import { nivelPorPuntaje, nuevaSenal, PUNTAJE } from './puntaje.js'

const ORGANISMO = /\.(?:gob|gov|edu|mil|int)\.ar$/i
const DE_CONTACTO = new Set(['wa.me', 'api.whatsapp.com', 'chat.whatsapp.com', 'web.whatsapp.com', 't.me', 'telegram.me', 'm.me'])
const CON_SU_CUENTA = /^(?:(?:docs|drive|calendar|classroom|meet|photos|mail|accounts)\.google\.com|forms\.gle|(?:www\.)?(?:notion\.so|canva\.com|github\.com|figma\.com|trello\.com|dropbox\.com)|[\w-]+\.sharepoint\.com|onedrive\.live\.com|forms\.office\.com|teams\.microsoft\.com)$/
const ARCHIVO_APK = /[\w-]\.apk\b/i

export function enlaceDeContacto(enlace) {
  return DE_CONTACTO.has(String(enlace?.host ?? '').replace(/^www\./, ''))
}

export function enlaceConfiable(enlace, abierto = null) {
  if (!enlace || enlace.sinSitio) return false
  const suyo = abierto && !abierto.fallo && abierto.de === enlace.url ? abierto : null
  const destino = suyo?.destino ? analizar(suyo.destino) : null
  const final = destino && !destino.sinSitio ? destino : enlace
  if (esPaginaPropia(final.url)) return true
  if (plataformaDe(final.host)) return false
  if (final.parecido || enlace.parecido) return false
  if (esDominioOficial(final.dominio) || ORGANISMO.test(final.host)) return true
  return Boolean(suyo && puestoValido(suyo.puesto_popular) && enlace.dominio === final.dominio)
}

export function sinReprocharHttp(enlace) {
  const cuentan = enlace.senales.filter((senal) => senal.puntos > 0)
  if (!cuentan.length || cuentan.some((senal) => senal.id !== 'sin_https')) return enlace
  const quitados = new Set(cuentan.map((senal) => senal.texto))
  return {
    ...enlace,
    puntuacion: 0,
    nivel: nivelPorPuntaje(0, enlace.sinVerificar),
    senales: enlace.senales.filter((senal) => senal.id !== 'sin_https'),
    motivos: enlace.motivos.filter((motivo) => !quitados.has(motivo)),
  }
}

export function leerMensaje(texto, { abierto = null, direcciones: sueltas = [], oficial = false, completos = false, conHttp = true } = {}) {
  const fuente = String(texto ?? '')
  const direcciones = [...new Set([...sueltas, ...enlacesDelTexto(fuente, { completos })].map(sacarEnvoltorio))]
  const enlaces = direcciones
    .map((direccion) => analizar(direccion))
    .filter(Boolean)
    .map((enlace) => (conHttp ? enlace : sinReprocharHttp(enlace)))
    .sort((a, b) => b.puntuacion - a.puntuacion)
  const sitios = enlaces.filter((enlace) => !enlaceDeContacto(enlace))
  const confiable = (enlace) => enlaceConfiable(enlace, abierto) || (oficial && enlace.puntuacion < PUNTAJE.umbrales.precaucion)
  const tipo = tipoDeEnlaces(sitios, confiable)
  const dominios = sitios.map((enlace) => (abierto?.de === enlace.url && abierto.destino ? analizar(abierto.destino)?.dominio : enlace.dominio))
  const engano = leerEngano(fuente, {
    enlace: oficial && tipo === 'ninguno' ? 'oficial' : tipo,
    esDeMarca: (id) => dominios.some((dominio) => dominioEsMarca(dominio, id)),
    conSuCuenta: sitios.length > 0 && sitios.every((enlace) => CON_SU_CUENTA.test(enlace.host)),
  })
  const destapado = destapar(fuente)
  const extras = []
  if (destapado !== fuente && tipo !== 'ninguno' && !completos) {
    extras.push(
      nuevaSenal({
        id: 'msj_enlace_camuflado',
        grupo: 'msj_disfraz',
        peso: 16,
        texto: 'Hay un enlace escrito camuflado para que no se lea de un vistazo.',
        fuerza: 'media',
      }),
    )
  }
  const armadas = sitios.filter((enlace) => ['contenido', 'temporal'].includes(enlace.plataforma?.tipo))
  const pideFuerte = ['clave', 'codigo', 'tarjeta'].some((id) => engano.pide.includes(id))
  if (armadas.length && pideFuerte && !oficial) {
    extras.push(
      nuevaSenal({
        id: 'msj_clave_en_pagina_gratis',
        grupo: 'msj_pagina_gratis',
        peso: 35,
        texto: `Te hace poner una clave o tu tarjeta en una página que cualquiera arma gratis en ${armadas[0].plataforma.plataforma}. Una empresa usa su propio sitio.`,
        fuerza: 'fuerte',
      }),
    )
  }
  return {
    engano,
    extras,
    enlaces,
    tipo,
    peor: peorEnlace(enlaces),
    traeApk: direcciones.some(esApk) || (!completos && (ARCHIVO_APK.test(fuente) || ARCHIVO_APK.test(destapado))),
  }
}
