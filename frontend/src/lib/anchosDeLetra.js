const COMUN = 556
const ANCHOS = new Map(
  Object.entries({
    222: "ijl'’‘",
    278: ' !,./:;\\[]|ft·I',
    333: '()-`r"“”¡',
    389: '*',
    500: 'ckscvxyzJ',
    584: '+<=>~',
    611: 'FTZ¿',
    667: '&ABEKPSVXY',
    722: 'CDHNRUw',
    778: 'GOQ',
    833: 'Mm',
    889: '%',
    944: 'W',
    1015: '@',
  }).flatMap(([ancho, letras]) => [...letras].map((letra) => [letra, Number(ancho)])),
)
const TILDES = /\p{M}/gu

export function anchoDeTexto(texto) {
  let total = 0
  for (const letra of String(texto ?? '').normalize('NFD').replace(TILDES, '')) total += ANCHOS.get(letra) ?? COMUN
  return total
}

export function parteDelAncho(texto, hasta, { pareja = false } = {}) {
  const largo = texto.length
  if (!largo || hasta <= 0) return 0
  if (hasta >= largo) return 1
  if (pareja) return hasta / largo
  const entero = anchoDeTexto(texto)
  return entero ? anchoDeTexto(texto.slice(0, hasta)) / entero : hasta / largo
}
