import { esPrivada } from './metaPaginas.js'

export const PASO_ESCALON = 80
export const TOPE_ESCALON = 480

export const SELECTORES_REVELAR = [
  '.sgp-hero-texto > *',
  '.sgp-escena',
  '.sgp-titulo-seccion',
  '.sgp-publico',
  '.caf-texto > *',
  '.caf-escena',
  '.sgp-por-dentro-cabeza',
  '.epd',
  '.sgp-enfoque-cabeza',
  '.sgp-pilares > li',
  '.sgp-cifras-titulo',
  '.sgp-datos > div',
  '.sgp-nota',
  '.sgp-producto',
  '.sgp-equipo-texto',
  '.sgp-equipo-lista > li',
  '.sgp-cierre-faro',
  '.sgp-cierre-centro > *',
  '.pe-hero-texto > *',
  '.pe-escena',
  '.pe-eti',
  '.pe-titulo',
  '.pe-juego-bajada',
  '.pe-colores > *',
  '.pe-color-gris',
  '.pe-ancho > .carrusel',
  '.eor',
  '.pantallas',
  '.pe-extension-texto > *',
  '.pe-instalar-texto',
  '.pe-extension-video',
  '.pe-lugar',
  '.pe-cierre-faro',
  '.pe-cierre-centro > *',
  '.em-hero-texto > *',
  '.de-escena',
  '.em-titulo',
  '.em-paso',
  '.em-video-texto',
  '.video-phishguard',
  '.em-incluye-texto',
  '.em-bento > *',
  '.em-escuelas-texto > *',
  '.de-escuela',
  '.em-precios-cabeza > *',
  '.calc',
  '.em-terminos',
  '.em-preguntas > details',
  '.em-cierre-faro',
  '.em-cierre-centro > *',
  '.ct-hero-cuerpo > *',
  '.ct-titulo',
  '.ct-motivo',
  '.ct-aviso-fila',
  '.lg-hero .lg-ancho > *',
  '.lg-corto',
  '.lg-seccion',
  '.ne > *',
]

export function revelarEnRuta(ruta, esApp = false) {
  return !esApp && !esPrivada(ruta)
}

export function demoraEscalonada(orden, paso = PASO_ESCALON, tope = TOPE_ESCALON) {
  const indice = Math.max(0, Math.floor(Number(orden) || 0))
  return Math.min(indice * paso, tope)
}

export function clasesDeSelector(selector) {
  return [...String(selector).matchAll(/\.([a-z][a-z0-9-]*)/g)].map((parte) => parte[1])
}
