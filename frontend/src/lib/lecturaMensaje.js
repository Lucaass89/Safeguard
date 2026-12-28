import { analizar, dominioEsMarca, esApk, esDominioOficial, esPaginaPropia, peorEnlace } from './analisis.js'
import { leerEngano, tipoDeEnlaces } from './engano.js'
import { destapar, enlacesDelTexto } from './enlacesTexto.js'
import { sacarEnvoltorio } from './envoltorios.js'
import { plataformaDe } from './marcas.js'
import { ENLACES_MAXIMOS } from './ordenes.js'
import { puestoValido } from './populares.js'
import { nivelPorPuntaje, nuevaSenal, PUNTAJE } from './puntaje.js'

const ORGANISMO = /\.(?:gob|gov|edu|mil|int)\.ar$/i
const DE_CONTACTO = new Set(['wa.me', 'api.whatsapp.com', 'chat.whatsapp.com', 'web.whatsapp.com', 't.me', 'telegram.me', 'm.me'])
const CON_SU_CUENTA = /^(?:(?:docs|drive|calendar|classroom|meet|photos|mail|accounts)\.google\.com|forms\.gle|(?:www\.)?(?:notion\.so|canva\.com|github\.com|figma\.com|trello\.com|dropbox\.com)|[\w-]+\.sharepoint\.com|onedrive\.live\.com|forms\.office\.com|teams\.microsoft\.com)$/
const ARCHIVO_APK = /[\w-]\.apk\b/i
const SIN_PUNTO = /^https?:\/\/[^./?#\s]*(?:[/?#]|$)/i

export const NOTA_DEMASIADOS = { id: 'demasiados_enlaces', texto: 'Trae demasiados enlaces para mirarlos todos.' }

const LEIDAS = new Map()

export function analizarDireccion(direccion) {
  if (LEIDAS.has(direccion)) return LEIDAS.get(direccion)
  if (LEIDAS.size > ENLACES_MAXIMOS) LEIDAS.clear()
  const leida = analizar(direccion)
  LEIDAS.set(direccion, leida)
  return leida
}

export function enlaceDeContacto(enlace) {
  return DE_CONTACTO.has(String(enlace?.host ?? '').replace(/^www\./, ''))
}

export function enlaceConfiable(enlace, abierto = null) {
  if (!enlace || enlace.sinSitio) return false
  const suyo = abierto && !abierto.fallo && abierto.de === enlace.url ? abierto : null
  const destino = suyo?.destino ? analizarDireccion(suyo.destino) : null
  const final = destino && !destino.sinSitio ? destino : enlace
  if (esPaginaPropia(final.url)) return true
  if (plataformaDe(final.host)) return false
  if (final.parecido || enlace.parecido) return false
  if (esDominioOficial(final.dominio) || ORGANISMO.test(final.host)) return true
  return Boolean(suyo && puestoValido(suyo.puesto_popular) && enlace.dominio === final.dominio)
}

const deUnaRedPropia = (enlace) => Boolean(enlace.deTuRed || (enlace.sinSitio && !enlace.puntuacion && SIN_PUNTO.test(enlace.url)))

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

function enlacesLeidos(direcciones, { completos, conHttp, abierto, aperturaDe }) {
  const leidos = direcciones
    .map((direccion) => analizarDireccion(direccion))
    .filter((enlace) => enlace && !(completos && deUnaRedPropia(enlace)))
    .map((enlace) => (conHttp ? enlace : sinReprocharHttp(enlace)))
    .sort((a, b) => b.puntuacion - a.puntuacion)
  const vistos = new Set()
  return leidos
    .filter((enlace) => !vistos.has(enlace.url) && vistos.add(enlace.url))
    .map((leido) => {
      const suyo = aperturaDe(leido)
      const enlace = suyo?.cerrado ?? leido
      return { enlace, principal: enlace.url === abierto?.de ? 0 : 1, conocido: enlaceDeContacto(enlace) || enlaceConfiable(enlace, suyo) ? 1 : 0 }
    })
    .sort((a, b) => a.principal - b.principal || b.enlace.puntuacion - a.enlace.puntuacion || a.conocido - b.conocido)
    .map(({ enlace }) => enlace)
}

export function leerMensaje(texto, { abierto = null, direcciones: sueltas = [], oficial = false, completos = false, conHttp = true } = {}) {
  const fuente = String(texto ?? '')
  const halladas = [...new Set([...sueltas, ...enlacesDelTexto(fuente, { completos })].map(sacarEnvoltorio))]
  const direcciones = halladas.slice(0, ENLACES_MAXIMOS)
  const aperturaDe = (enlace) => (enlace.url === abierto?.de ? abierto : (abierto?.otros?.get(enlace.url) ?? null))
  const enlaces = enlacesLeidos(direcciones, { completos, conHttp, abierto, aperturaDe })
  const sitios = enlaces.filter((enlace) => !enlaceDeContacto(enlace) && !enlace.deTuRed)
  const confiable = (enlace) => enlaceConfiable(enlace, aperturaDe(enlace)) || (oficial && enlace.puntuacion < PUNTAJE.umbrales.precaucion)
  const tipo = tipoDeEnlaces(sitios, confiable)
  const dominios = new Set(
    sitios.map((enlace) => {
      const destino = aperturaDe(enlace)?.destino
      return destino ? analizarDireccion(destino)?.dominio : enlace.dominio
    }),
  )
  const engano = leerEngano(fuente, {
    enlace: oficial && tipo === 'ninguno' ? 'oficial' : tipo,
    esDeMarca: (id) => [...dominios].some((dominio) => dominioEsMarca(dominio, id)),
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
    peor: enlaces.find((enlace) => enlace.url === abierto?.de) ?? peorEnlace(enlaces),
    sobran: halladas.length > direcciones.length,
    traeApk: direcciones.some(esApk) || (!completos && (ARCHIVO_APK.test(fuente) || ARCHIVO_APK.test(destapado))),
  }
}
