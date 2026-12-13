const CITADO = /"([^"]{2,80})"/g
const FINAL = /^El final (\.[a-z0-9-]+) /i
const MARCA = /^Usa el nombre de .+? \(([^()\s]+)\)/

function buscados(motivo) {
  const texto = String(motivo ?? '')
  const lista = [...texto.matchAll(CITADO)].map((encontrado) => encontrado[1])
  const final = texto.match(FINAL)
  if (final) lista.push(final[1])
  const marca = texto.match(MARCA)
  if (marca) lista.push(marca[1].split('.')[0])
  return lista
}

function libre(desde, largo, marcas) {
  return marcas.every((marca) => desde + largo <= marca.desde || desde >= marca.hasta)
}

function ubicar(texto, aguja, marcas) {
  if (aguja.startsWith('.')) {
    const desde = texto.length - aguja.length
    return texto.endsWith(aguja) && libre(desde, aguja.length, marcas) ? desde : -1
  }
  let desde = texto.indexOf(aguja)
  while (desde !== -1 && !libre(desde, aguja.length, marcas)) desde = texto.indexOf(aguja, desde + 1)
  return desde
}

export function pistasDominio(dominio, motivos = []) {
  const texto = String(dominio ?? '')
  if (!texto) return []
  const bajo = texto.toLowerCase()
  const marcas = []
  motivos.forEach((motivo, indice) => {
    for (const buscado of buscados(motivo)) {
      const aguja = buscado.toLowerCase()
      if (aguja.length < 2 || aguja === bajo) continue
      const desde = ubicar(bajo, aguja, marcas)
      if (desde === -1) continue
      marcas.push({ desde, hasta: desde + aguja.length, numero: indice + 1 })
      break
    }
  })
  marcas.sort((a, b) => a.desde - b.desde)
  const tramos = []
  let cursor = 0
  for (const marca of marcas) {
    if (marca.desde > cursor) tramos.push({ texto: texto.slice(cursor, marca.desde) })
    tramos.push({ texto: texto.slice(marca.desde, marca.hasta), numero: marca.numero })
    cursor = marca.hasta
  }
  if (cursor < texto.length) tramos.push({ texto: texto.slice(cursor) })
  return tramos
}
