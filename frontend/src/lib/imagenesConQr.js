const MAXIMO_IMAGENES = 6
const PESO_IMAGEN = 4_000_000
const LADOS_COMUNES = [1600]
const LADOS_DE_FOTO = [1600, 3200]

function pixelesDe(mapa, lado) {
  const escala = Math.min(1, lado / Math.max(mapa.width, mapa.height))
  const lienzo = document.createElement('canvas')
  lienzo.width = Math.max(1, Math.round(mapa.width * escala))
  lienzo.height = Math.max(1, Math.round(mapa.height * escala))
  const contexto = lienzo.getContext('2d', { willReadFrequently: true })
  contexto.fillStyle = '#ffffff'
  contexto.fillRect(0, 0, lienzo.width, lienzo.height)
  contexto.drawImage(mapa, 0, 0, lienzo.width, lienzo.height)
  return contexto.getImageData(0, 0, lienzo.width, lienzo.height)
}

export async function codigosEn(bytes, tipo = '', lados = LADOS_COMUNES) {
  const [{ leerCodigosConLugar }, mapa] = await Promise.all([import('./lectorQr.js'), createImageBitmap(new Blob([bytes], tipo ? { type: tipo } : undefined))])
  try {
    for (const lado of lados) {
      const codigos = await leerCodigosConLugar(pixelesDe(mapa, lado))
      if (codigos.length || Math.max(mapa.width, mapa.height) <= lado) return codigos
    }
    return []
  } finally {
    mapa.close?.()
  }
}

export async function codigosDeImagenes(imagenes, leer = codigosEn) {
  const elegidas = (imagenes ?? []).filter((imagen) => imagen.bytes?.length > 200 && imagen.bytes.length <= PESO_IMAGEN).slice(0, MAXIMO_IMAGENES)
  const leidas = await Promise.all(elegidas.map((imagen) => leer(imagen.bytes, imagen.tipo).catch(() => [])))
  return leidas.flat()
}

export function codigosDeFoto({ bytes, tipo }, leer = codigosEn) {
  return leer(bytes, tipo, LADOS_DE_FOTO).catch(() => null)
}
