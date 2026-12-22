import { leerCodigosConLugar } from './lectorQr.js'
import { lugarEnElTotal, recorteDelCodigo } from './recorteQr.js'

const LADO_FOTO = 360
const LADO_AJUSTADO = 960
const LADO_COMPLETO = 1280
const LADOS_DE_ARCHIVO = [1600, 3200]

export function nuevoLienzo(ancho, alto, lienzo = document.createElement('canvas')) {
  if (lienzo.width !== ancho) lienzo.width = ancho
  if (lienzo.height !== alto) lienzo.height = alto
  return lienzo
}

export function fotoDelCodigo(lienzo, lugar) {
  const { x, y, lado } = recorteDelCodigo(lugar, lienzo.width, lienzo.height)
  const salida = Math.min(LADO_FOTO, lado)
  const foto = nuevoLienzo(salida, salida)
  foto.getContext('2d').drawImage(lienzo, x, y, lado, lado, 0, 0, salida, salida)
  return foto.toDataURL('image/jpeg', 0.84)
}

export function escenaDe(lienzo, codigos) {
  return { imagen: lienzo.toDataURL('image/jpeg', 0.8), ancho: lienzo.width, alto: lienzo.height, lugar: codigos.length === 1 ? codigos[0].lugar : null }
}

function sinRepetir(codigos) {
  const vistos = new Map()
  for (const codigo of codigos) if (!vistos.has(codigo.texto)) vistos.set(codigo.texto, codigo)
  return [...vistos.values()]
}

export async function codigosDelCuadro(video, lienzo, modo) {
  const ancho = video.videoWidth
  const alto = video.videoHeight
  if (!ancho || !alto) return []
  const lado = Math.min(ancho, alto)
  const margen = Math.floor(lado * 0.18)
  const recorte =
    modo === 'ajustado'
      ? { x: Math.floor((ancho - lado) / 2) + margen, y: Math.floor((alto - lado) / 2) + margen, ancho: lado - margen * 2, alto: lado - margen * 2 }
      : { x: 0, y: 0, ancho, alto }
  const escala = modo === 'ajustado' ? LADO_AJUSTADO / recorte.ancho : Math.min(1, LADO_COMPLETO / Math.max(ancho, alto))
  nuevoLienzo(Math.round(recorte.ancho * escala), Math.round(recorte.alto * escala), lienzo)
  const contexto = lienzo.getContext('2d', { willReadFrequently: true })
  if (!contexto) return []
  contexto.imageSmoothingEnabled = false
  contexto.drawImage(video, recorte.x, recorte.y, recorte.ancho, recorte.alto, 0, 0, lienzo.width, lienzo.height)
  const leidos = await leerCodigosConLugar(contexto.getImageData(0, 0, lienzo.width, lienzo.height)).catch(() => [])
  return sinRepetir(leidos.map(({ texto, ...lugar }) => ({ texto, lugar: lugarEnElTotal(lugar, recorte, ancho, alto) })))
}

export function congelar(video, codigos) {
  const escala = Math.min(1, LADO_COMPLETO / Math.max(video.videoWidth, video.videoHeight))
  const lienzo = nuevoLienzo(Math.round(video.videoWidth * escala), Math.round(video.videoHeight * escala))
  lienzo.getContext('2d').drawImage(video, 0, 0, lienzo.width, lienzo.height)
  return { codigos: codigos.map((codigo) => ({ ...codigo, foto: fotoDelCodigo(lienzo, codigo.lugar) })), escena: escenaDe(lienzo, codigos) }
}

export async function codigosDeArchivo(archivo) {
  const mapa = await createImageBitmap(archivo)
  const mayor = Math.max(mapa.width, mapa.height)
  try {
    for (const lado of LADOS_DE_ARCHIVO) {
      const escala = Math.min(1, lado / mayor)
      const lienzo = nuevoLienzo(Math.max(1, Math.round(mapa.width * escala)), Math.max(1, Math.round(mapa.height * escala)))
      const contexto = lienzo.getContext('2d', { willReadFrequently: true })
      contexto.fillStyle = '#ffffff'
      contexto.fillRect(0, 0, lienzo.width, lienzo.height)
      contexto.drawImage(mapa, 0, 0, lienzo.width, lienzo.height)
      const leidos = sinRepetir((await leerCodigosConLugar(contexto.getImageData(0, 0, lienzo.width, lienzo.height))).map(({ texto, ...lugar }) => ({ texto, lugar })))
      if (leidos.length) return { codigos: leidos.map((codigo) => ({ ...codigo, foto: fotoDelCodigo(lienzo, codigo.lugar) })), escena: { ...escenaDe(lienzo, leidos), entera: true } }
      if (mayor <= lado) break
    }
    return { codigos: [], escena: null }
  } finally {
    mapa.close?.()
  }
}
