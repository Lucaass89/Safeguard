import { inflar } from './inflar.js'
import { lector } from './zip.js'

const LIMITE = 3000
const LIMITE_RENGLONES = 40_000

function nombresRar4(bytes, leer) {
  const entradas = []
  let cifrado = false
  let lugar = 7
  while (lugar + 7 < bytes.length && entradas.length < LIMITE) {
    const tipo = bytes[lugar + 2]
    const banderas = leer.u16(lugar + 3)
    const cabecera = leer.u16(lugar + 5)
    if (cabecera < 7) break
    if (tipo === 0x73 && banderas & 0x80) return { entradas, cifrado: true, oculto: true }
    let salto = cabecera + (banderas & 0x8000 ? leer.u32(lugar + 7) : 0)
    if (tipo === 0x74) {
      const largoNombre = leer.u16(lugar + 26)
      const inicio = lugar + 32 + (banderas & 0x100 ? 8 : 0)
      const nombre = new TextDecoder('windows-1252').decode(bytes.subarray(inicio, inicio + largoNombre)).split('\0')[0]
      if (banderas & 4) cifrado = true
      entradas.push({ nombre: nombre.replace(/\\/g, '/'), tamano: leer.u32(lugar + 11) })
      salto = cabecera + leer.u32(lugar + 7)
    }
    lugar += salto
  }
  return { entradas, cifrado }
}

function nombresRar5(bytes) {
  const entradas = []
  let cifrado = false
  let lugar = 8
  const numero = () => {
    let valor = 0
    let factor = 1
    for (let i = 0; i < 9 && lugar < bytes.length; i += 1) {
      const byte = bytes[lugar++]
      valor += (byte & 0x7f) * factor
      if (!(byte & 0x80)) break
      factor *= 128
    }
    return valor
  }
  while (lugar + 7 < bytes.length && entradas.length < LIMITE) {
    lugar += 4
    const largo = numero()
    const comienzo = lugar
    const tipo = numero()
    const banderas = numero()
    const extra = banderas & 1 ? numero() : 0
    const datos = banderas & 2 ? numero() : 0
    if (!largo) break
    if (tipo === 4) return { entradas, cifrado: true, oculto: true }
    if (tipo === 2) {
      const propias = numero()
      const tamano = numero()
      numero()
      if (propias & 2) lugar += 4
      if (propias & 4) lugar += 4
      numero()
      numero()
      const largoNombre = numero()
      entradas.push({ nombre: new TextDecoder('utf-8').decode(bytes.subarray(lugar, lugar + largoNombre)), tamano })
      if (extra) {
        const fin = comienzo + largo
        lugar = Math.max(comienzo, fin - extra)
        while (lugar < fin) {
          const paso = numero()
          const siguiente = lugar + paso
          if (!paso) break
          if (numero() === 1) cifrado = true
          lugar = siguiente
        }
      }
    }
    lugar = comienzo + largo + datos
  }
  return { entradas, cifrado }
}

export function leerRar(bytes) {
  const leer = lector(bytes)
  return bytes[6] === 1 ? nombresRar5(bytes) : nombresRar4(bytes, leer)
}

export function leerTar(bytes) {
  const entradas = []
  let lugar = 0
  while (lugar + 512 <= bytes.length && bytes[lugar] && entradas.length < LIMITE) {
    const texto = (desde, largo) => new TextDecoder('utf-8').decode(bytes.subarray(lugar + desde, lugar + desde + largo)).split('\0')[0]
    const tamano = Number.parseInt(texto(124, 12).trim(), 8) || 0
    if (['0', '', '7'].includes(texto(156, 1))) entradas.push({ nombre: `${texto(345, 155) ? `${texto(345, 155)}/` : ''}${texto(0, 100)}`, tamano, desde: lugar + 512 })
    lugar += 512 + Math.ceil(tamano / 512) * 512
  }
  return { entradas, incompleto: entradas.length >= LIMITE || lugar + 512 > bytes.length }
}

export function esTar(bytes) {
  return bytes.length > 262 && new TextDecoder('latin1').decode(bytes.subarray(257, 262)) === 'ustar'
}

export function leerGzip(bytes, { limite = 24_000_000 } = {}) {
  if (bytes[0] !== 0x1f || bytes[1] !== 0x8b) return null
  const banderas = bytes[3]
  let lugar = 10
  if (banderas & 4) lugar += 2 + (bytes[lugar] | (bytes[lugar + 1] << 8))
  let nombre = ''
  if (banderas & 8) {
    const fin = bytes.indexOf(0, lugar)
    nombre = new TextDecoder('windows-1252').decode(bytes.subarray(lugar, fin))
    lugar = fin + 1
  }
  if (banderas & 16) lugar = bytes.indexOf(0, lugar) + 1
  if (banderas & 2) lugar += 2
  const { datos, completo } = inflar(bytes.subarray(lugar), { zlib: false, limite })
  return { nombre, datos, completo }
}

export function leerDisco(bytes) {
  const leer = lector(bytes)
  const sector = 2048
  let descriptor = 16 * sector
  let elegido = descriptor
  let ancho = false
  for (let i = 0; i < 16 && bytes[descriptor] !== 255 && descriptor < bytes.length; i += 1, descriptor += sector) {
    if (bytes[descriptor] === 2 && bytes[descriptor + 88] === 0x25 && bytes[descriptor + 89] === 0x2f) {
      elegido = descriptor
      ancho = true
    }
  }
  const entradas = []
  const pendientes = [[leer.u32(elegido + 158), leer.u32(elegido + 166), '', 0]]
  const vistos = new Set()
  let renglones = 0
  while (pendientes.length && entradas.length < LIMITE && renglones < LIMITE_RENGLONES) {
    const [bloque, tamano, camino, nivel] = pendientes.pop()
    if (vistos.has(bloque) || nivel > 5) continue
    vistos.add(bloque)
    let lugar = bloque * sector
    const fin = Math.min(bytes.length, lugar + Math.min(tamano, 400_000))
    while (lugar < fin && renglones < LIMITE_RENGLONES) {
      const largo = bytes[lugar]
      renglones += 1
      if (!largo) {
        lugar = (Math.floor(lugar / sector) + 1) * sector
        continue
      }
      const crudo = bytes.subarray(lugar + 33, lugar + 33 + bytes[lugar + 32])
      if (crudo.length > 1 || crudo[0] > 1) {
        const nombre = new TextDecoder(ancho ? 'utf-16be' : 'windows-1252').decode(crudo).replace(/;\d+$/, '')
        const esCarpeta = Boolean(bytes[lugar + 25] & 2)
        const oculto = Boolean(bytes[lugar + 25] & 1)
        if (esCarpeta) pendientes.push([leer.u32(lugar + 2), leer.u32(lugar + 10), `${camino}${nombre}/`, nivel + 1])
        else entradas.push({ nombre: `${camino}${nombre}`, tamano: leer.u32(lugar + 10), oculto, desde: leer.u32(lugar + 2) * sector })
      }
      lugar += largo
    }
  }
  return { entradas, incompleto: pendientes.length > 0 || renglones >= LIMITE_RENGLONES }
}
