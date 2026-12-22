const MAXIMO_IMAGENES = 6
const PESO_IMAGEN = 4_000_000
const LADO = 1600

export async function pixelesDe(bytes, tipo = '') {
  const mapa = await createImageBitmap(new Blob([bytes], tipo ? { type: tipo } : undefined))
  const escala = Math.min(1, LADO / Math.max(mapa.width, mapa.height))
  const lienzo = document.createElement('canvas')
  lienzo.width = Math.max(1, Math.round(mapa.width * escala))
  lienzo.height = Math.max(1, Math.round(mapa.height * escala))
  const contexto = lienzo.getContext('2d', { willReadFrequently: true })
  contexto.fillStyle = '#ffffff'
  contexto.fillRect(0, 0, lienzo.width, lienzo.height)
  contexto.drawImage(mapa, 0, 0, lienzo.width, lienzo.height)
  mapa.close?.()
  return contexto.getImageData(0, 0, lienzo.width, lienzo.height)
}

export async function codigosEn(bytes, tipo = '') {
  const [{ leerCodigosConLugar }, pixeles] = await Promise.all([import('./lectorQr.js'), pixelesDe(bytes, tipo)])
  return leerCodigosConLugar(pixeles)
}

export async function codigosDeImagenes(imagenes, leer = codigosEn) {
  const elegidas = (imagenes ?? []).filter((imagen) => imagen.bytes?.length > 200 && imagen.bytes.length <= PESO_IMAGEN).slice(0, MAXIMO_IMAGENES)
  const leidas = await Promise.all(elegidas.map((imagen) => leer(imagen.bytes, imagen.tipo).catch(() => [])))
  return leidas.flat()
}
