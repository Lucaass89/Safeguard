function sinTildes(texto) {
  return String(texto ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
}

export function coincideBusqueda(campos, busqueda) {
  const palabras = sinTildes(busqueda).split(/\s+/).filter(Boolean)
  if (palabras.length === 0) return true
  const textos = campos.map(sinTildes)
  return palabras.every((palabra) => textos.some((texto) => texto.includes(palabra)))
}
