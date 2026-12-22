import { motivosLimpios } from './analisis.js'

const claro = (motivo) => motivosLimpios([motivo]).join(' ')

export function numerosDe(motivos, repetidos = new Map()) {
  const numeros = new Map((motivos ?? []).map((motivo, indice) => [claro(motivo), indice + 1]))
  for (const [motivo, elQueQuedo] of repetidos) {
    const numero = numeros.get(claro(elQueQuedo))
    if (numero) numeros.set(claro(motivo), numero)
  }
  return numeros
}

export function numeroDe(numeros, motivo) {
  return numeros?.get(claro(motivo)) ?? null
}

const RESTO_MINIMO = 4

function cortar(larga, corta) {
  const partes = [
    { ...larga, hasta: corta.desde, cortada: true },
    { ...larga, desde: corta.hasta, cortada: true },
  ].filter((parte) => parte.hasta - parte.desde >= RESTO_MINIMO)
  return partes.length ? partes : null
}

function encajar(elegidas, marca) {
  const choca = elegidas.filter((otra) => marca.desde < otra.hasta && marca.hasta > otra.desde)
  if (!choca.length) return [...elegidas, marca]
  const [otra] = choca
  const adentro = marca.desde >= otra.desde && marca.hasta <= otra.hasta
  if (choca.length > 1 || !adentro || !marca.numero || marca.numero === otra.numero || otra.enlace) return elegidas
  const partes = cortar(otra, marca)
  return partes ? [...elegidas.filter((una) => una !== otra), ...partes, marca] : elegidas
}

export function elegirMarcas(candidatas) {
  return [...candidatas]
    .filter((marca) => marca.hasta > marca.desde)
    .sort((a, b) => (a.numero ?? 99) - (b.numero ?? 99) || b.hasta - b.desde - (a.hasta - a.desde))
    .reduce(encajar, [])
    .sort((a, b) => a.desde - b.desde)
}

export function marcasDeEvidencias(evidencias, numeros, { desde = 0, hasta = Infinity } = {}) {
  return elegirMarcas(
    (evidencias ?? [])
      .filter((evidencia) => evidencia.hasta > desde && evidencia.desde < hasta)
      .map((evidencia) => ({
        desde: Math.max(evidencia.desde, desde) - desde,
        hasta: Math.min(evidencia.hasta, hasta) - desde,
        numero: numeroDe(numeros, evidencia.texto),
        texto: evidencia.texto,
      })),
  )
}

function bordes(fuente, desde, hasta, cortada) {
  if (!cortada || hasta <= desde) return [desde, hasta]
  const tramo = fuente.slice(desde, hasta)
  const limpio = tramo.replace(/^[\s,.;:!?)]+|[\s,;:(]+$/g, '')
  if (!limpio) return [desde, desde]
  const inicio = desde + tramo.indexOf(limpio)
  return [inicio, inicio + limpio.length]
}

export function partirConMarcas(texto, marcas) {
  const fuente = String(texto ?? '')
  const tramos = []
  let lugar = 0
  for (const marca of marcas) {
    const [desde, hasta] = bordes(fuente, Math.max(marca.desde, lugar), Math.min(marca.hasta, fuente.length), marca.cortada)
    if (hasta <= desde) continue
    if (desde > lugar) tramos.push({ texto: fuente.slice(lugar, desde) })
    tramos.push({ ...marca, texto: fuente.slice(desde, hasta), motivo: marca.texto, marcado: true })
    lugar = hasta
  }
  if (lugar < fuente.length) tramos.push({ texto: fuente.slice(lugar) })
  return tramos
}
