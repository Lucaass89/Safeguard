import { inflar } from './inflar.js'

const LIMITE_ENTRADAS = 20_000

export function lector(bytes) {
  const vista = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const seguro = (lugar, largo) => lugar >= 0 && lugar + largo <= bytes.length
  return {
    largo: bytes.length,
    u8: (lugar) => (seguro(lugar, 1) ? bytes[lugar] : 0),
    u16: (lugar) => (seguro(lugar, 2) ? vista.getUint16(lugar, true) : 0),
    u32: (lugar) => (seguro(lugar, 4) ? vista.getUint32(lugar, true) : 0),
    entero: seguro,
  }
}

function nombreDe(bytes, unicode) {
  if (!unicode) {
    try {
      return new TextDecoder('utf-8', { fatal: true }).decode(bytes)
    } catch {
      return new TextDecoder('windows-1252').decode(bytes)
    }
  }
  return new TextDecoder('utf-8').decode(bytes)
}

function finDelDirectorio(bytes, leer) {
  const tope = Math.max(0, bytes.length - 65_557)
  for (let i = bytes.length - 22; i >= tope; i -= 1) {
    if (bytes[i] === 0x50 && leer.u32(i) === 0x06054b50) return i
  }
  return -1
}

function delDirectorio(bytes, leer) {
  const fin = finDelDirectorio(bytes, leer)
  if (fin === -1) return null
  const tamano = leer.u32(fin + 12)
  const anotado = leer.u32(fin + 16)
  let lugar = anotado
  let corrimiento = 0
  if (leer.u32(lugar) !== 0x02014b50) {
    lugar = fin - tamano
    corrimiento = lugar - anotado
    if (leer.u32(lugar) !== 0x02014b50) return tamano === 0 ? { entradas: [], completo: true } : null
  }
  const entradas = []
  while (leer.u32(lugar) === 0x02014b50 && entradas.length < LIMITE_ENTRADAS) {
    const banderas = leer.u16(lugar + 8)
    const largoNombre = leer.u16(lugar + 28)
    const inicioNombre = lugar + 46
    entradas.push({
      nombre: nombreDe(bytes.subarray(inicioNombre, inicioNombre + largoNombre), Boolean(banderas & 0x800)),
      metodo: leer.u16(lugar + 10),
      cifrada: Boolean(banderas & 1),
      comprimido: leer.u32(lugar + 20),
      tamano: leer.u32(lugar + 24),
      lugar: leer.u32(lugar + 42) + corrimiento,
    })
    lugar = inicioNombre + largoNombre + leer.u16(lugar + 30) + leer.u16(lugar + 32)
  }
  return { entradas, completo: entradas.length >= leer.u16(fin + 10) && leer.u32(lugar) !== 0x02014b50 }
}

function delCuerpo(bytes, leer) {
  const entradas = []
  let lugar = 0
  while (lugar + 30 < bytes.length && entradas.length < LIMITE_ENTRADAS) {
    if (leer.u32(lugar) !== 0x04034b50) {
      const siguiente = bytes.indexOf(0x50, lugar + 1)
      if (siguiente === -1) break
      lugar = siguiente
      continue
    }
    const banderas = leer.u16(lugar + 6)
    const largoNombre = leer.u16(lugar + 26)
    const inicioDatos = lugar + 30 + largoNombre + leer.u16(lugar + 28)
    entradas.push({
      nombre: nombreDe(bytes.subarray(lugar + 30, lugar + 30 + largoNombre), Boolean(banderas & 0x800)),
      metodo: leer.u16(lugar + 8),
      cifrada: Boolean(banderas & 1),
      comprimido: leer.u32(lugar + 18),
      tamano: leer.u32(lugar + 22),
      lugar,
    })
    lugar = inicioDatos + leer.u32(lugar + 18)
  }
  return entradas
}

export function leerZip(bytes) {
  const leer = lector(bytes)
  const { entradas, completo } = delDirectorio(bytes, leer) ?? { entradas: delCuerpo(bytes, leer), completo: false }
  const total = entradas.reduce((suma, entrada) => suma + entrada.tamano, 0)
  return { entradas, total, cifrado: entradas.some((entrada) => entrada.cifrada), incompleto: !completo }
}

export function abrirDelZip(bytes, entrada, { limite = 16_000_000 } = {}) {
  if (!entrada || entrada.cifrada) return null
  const leer = lector(bytes)
  if (leer.u32(entrada.lugar) !== 0x04034b50) return null
  const inicio = entrada.lugar + 30 + leer.u16(entrada.lugar + 26) + leer.u16(entrada.lugar + 28)
  const crudo = bytes.subarray(inicio, entrada.comprimido ? inicio + entrada.comprimido : bytes.length)
  const { comprimido, metodo } = entrada
  if (metodo === 0) return { datos: crudo.subarray(0, limite), completo: crudo.length <= limite && crudo.length >= comprimido }
  return metodo === 8 ? inflar(crudo, { limite, zlib: false }) : null
}

export function sacarDelZip(bytes, entrada, opciones) {
  return abrirDelZip(bytes, entrada, opciones)?.datos ?? null
}
