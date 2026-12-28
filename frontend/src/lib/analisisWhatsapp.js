import { nivelDesde, POCO_TEXTO } from './analisis.js'
import { enlacesEn } from './enlacesTexto.js'
import { leerMensaje, NOTA_DEMASIADOS } from './lecturaMensaje.js'
import { nuevaSenal, puntajeFinal } from './puntaje.js'
import { sinCbu, telefonosDeAfuera, telefonosEn } from './telefonos.js'

export { enlacesEn, sinCbu }

export const MOTIVO_APK_MENSAJE =
  'Te manda una app para instalar (.apk). Los bancos, los organismos y las empresas no mandan apps por mensaje: no la instales, aunque diga que es un comprobante.'

const SIN_NADA = 'No encontramos un pedido de plata, de claves ni de datos en el mensaje. Igual, si te piden un código que te llegó, no lo pases.'

const PALABRAS_MINIMAS = 3
const ENLACES_CON_MOTIVO = 10
const PALABRA = /\p{L}{2,}/gu

export function extraerNumeros(texto) {
  return telefonosEn(texto).map((telefono) => telefono.texto)
}

const sinSenales = (motivo) => motivo.startsWith('No aparecen')

export function analizarWhatsapp(crudo, { abierto = null } = {}) {
  const texto = (crudo ?? '').trim()
  if (!texto) return null

  const { engano, extras, enlaces, peor, traeApk, sobran } = leerMensaje(texto, { abierto })
  const propias = [...engano.senales, ...extras]
  if (traeApk) {
    propias.unshift(nuevaSenal({ id: 'msj_apk', grupo: 'archivo', peso: 60, texto: MOTIVO_APK_MENSAJE, fuerza: 'fuerte' }))
  }
  const senales = [...propias, ...(peor?.senales ?? []).filter((senal) => senal.id !== 'tope_sin_senal_fuerte')]
  const puntos = propias.reduce((total, senal) => total + senal.puntos, 0) + (peor?.puntuacion ?? 0)
  const puntuacion = puntajeFinal(puntos, senales)
  const textoCorto = !senales.length && !enlaces.length && (texto.match(PALABRA) ?? []).length < PALABRAS_MINIMAS
  const sinVerificar = textoCorto || sobran || enlaces.some((enlace) => enlace.sinVerificar)
  const conMotivo = enlaces.filter((enlace) => enlace.puntuacion > 0 || enlace.sinVerificar || enlace === peor).slice(0, ENLACES_CON_MOTIVO)

  const motivos = [
    ...(traeApk ? [MOTIVO_APK_MENSAJE] : []),
    ...engano.motivos,
    ...extras.map((senal) => senal.texto),
    ...conMotivo.flatMap((enlace) => enlace.motivos.filter((motivo) => !sinSenales(motivo))),
  ]
  if (sobran) {
    motivos.push(NOTA_DEMASIADOS.texto)
    senales.push(nuevaSenal({ peso: 0, grupo: 'nota', fuerza: null, ...NOTA_DEMASIADOS }))
  }
  if (textoCorto) motivos.push(POCO_TEXTO)
  if (motivos.length === 0) motivos.push(enlaces.length > 0 ? 'No aparecen señales fuertes en la dirección.' : SIN_NADA)

  return {
    url: peor?.url ?? 'mensaje-whatsapp',
    host: peor?.host ?? null,
    dominio: peor?.dominio ?? 'whatsapp',
    puntuacion,
    nivel: nivelDesde(puntuacion, sinVerificar),
    sinVerificar,
    faltaMirar: sobran,
    plataforma: peor?.plataforma ?? null,
    parecido: peor?.parecido ?? null,
    diferencia: peor?.diferencia ?? null,
    motivos: [...new Set(motivos)],
    siNada: SIN_NADA,
    senales,
    enlaces,
    numeros: telefonosDeAfuera(texto).map((telefono) => telefono.texto),
    texto,
    contenido: 'mensaje',
    pide: engano.pide,
    evidencias: engano.evidencias,
  }
}
