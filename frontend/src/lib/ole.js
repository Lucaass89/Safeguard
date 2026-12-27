import { lector } from './zip.js'

const LIBRE = 0xffffffff
const FIN = 0xfffffffe
const LIMITE_SECTORES = 200_000
const LIMITE_ENTRADAS = 4000
const MARGEN = 4_000_000
const LIMITE_CODIGO = 8_000_000
const TROZO_VBA = 4096

export function esOle(bytes) {
  return bytes?.length > 512 && bytes[0] === 0xd0 && bytes[1] === 0xcf && bytes[2] === 0x11 && bytes[3] === 0xe0
}

export function leerOle(bytes) {
  if (!esOle(bytes)) return null
  const leer = lector(bytes)
  const tamano = 1 << leer.u16(30)
  const tamanoChico = 1 << leer.u16(32)
  const corte = leer.u32(56) || 4096
  if (tamano < 128 || tamano > 65_536 || tamanoChico < 1 || tamanoChico > tamano) return null
  const enElArchivo = Math.ceil(leer.largo / tamano)
  const lugarDe = (sector) => (sector + 1) * tamano
  const porSector = tamano / 4

  const sectoresFat = []
  for (let i = 0; i < 109; i += 1) {
    const sector = leer.u32(76 + i * 4)
    if (sector < FIN) sectoresFat.push(sector)
  }
  let siguiente = leer.u32(68)
  for (let vueltas = 0; siguiente < enElArchivo && vueltas < enElArchivo; vueltas += 1) {
    const lugar = lugarDe(siguiente)
    for (let i = 0; i < porSector - 1; i += 1) {
      const sector = leer.u32(lugar + i * 4)
      if (sector < FIN) sectoresFat.push(sector)
    }
    siguiente = leer.u32(lugar + tamano - 4)
  }
  const enFat = (sector) => {
    const propio = sectoresFat[Math.floor(sector / porSector)]
    return propio === undefined ? LIBRE : leer.u32(lugarDe(propio) + (sector % porSector) * 4)
  }
  const cadena = (primero, seguir = enFat, tope = enElArchivo) => {
    const lista = []
    const vistos = new Set()
    let sector = primero
    while (sector < tope && !vistos.has(sector) && lista.length < LIMITE_SECTORES) {
      vistos.add(sector)
      lista.push(sector)
      sector = seguir(sector)
    }
    return lista
  }
  const juntar = (sectores, largo, lugar, cuanto) => {
    const total = Math.min(largo, sectores.length * cuanto)
    const salida = new Uint8Array(total)
    let escrito = 0
    for (const sector of sectores) {
      if (escrito >= total) break
      const inicio = lugar(sector)
      const trozo = bytes.subarray(inicio, inicio + Math.min(cuanto, total - escrito))
      salida.set(trozo, escrito)
      escrito += cuanto
    }
    return salida
  }

  const directorio = juntar(cadena(leer.u32(48)), Infinity, lugarDe, tamano)
  const enDirectorio = lector(directorio)
  const crudas = []
  for (let i = 0; i + 128 <= directorio.length && crudas.length < LIMITE_ENTRADAS; i += 128) {
    const largoNombre = Math.min(64, enDirectorio.u16(i + 64))
    crudas.push({
      nombre: new TextDecoder('utf-16le').decode(directorio.subarray(i, i + Math.max(0, largoNombre - 2))),
      tipo: directorio[i + 66],
      izquierda: enDirectorio.u32(i + 68),
      derecha: enDirectorio.u32(i + 72),
      hijo: enDirectorio.u32(i + 76),
      primero: enDirectorio.u32(i + 116),
      tamano: enDirectorio.u32(i + 120),
    })
  }
  const raiz = crudas[0]
  if (!raiz) return null
  const chica = juntar(cadena(raiz.primero), raiz.tamano, lugarDe, tamano)
  const fatChica = lector(juntar(cadena(leer.u32(60)), Infinity, lugarDe, tamano))
  const chicosEnElArchivo = Math.ceil(chica.length / tamanoChico)
  const enFatChica = (sector) => (sector * 4 + 4 <= fatChica.largo ? fatChica.u32(sector * 4) : LIBRE)

  const ole = { entradas: [], agotado: false }
  let queda = leer.largo * 4 + MARGEN
  const contenido = (entrada) => {
    if (entrada.tamano >= corte) return juntar(cadena(entrada.primero), entrada.tamano, lugarDe, tamano)
    const sectores = cadena(entrada.primero, enFatChica, chicosEnElArchivo)
    const salida = new Uint8Array(Math.min(entrada.tamano, sectores.length * tamanoChico))
    let escrito = 0
    for (const sector of sectores) {
      if (escrito >= salida.length) break
      salida.set(chica.subarray(sector * tamanoChico, sector * tamanoChico + Math.min(tamanoChico, salida.length - escrito)), escrito)
      escrito += tamanoChico
    }
    return salida
  }

  const conTope = (entrada) => {
    if (queda <= 0) {
      ole.agotado = true
      return new Uint8Array()
    }
    const datos = contenido(entrada)
    queda -= datos.length
    return datos
  }

  const vistas = new Set([0])
  const pendientes = [[raiz.hijo, '']]
  while (pendientes.length && ole.entradas.length < LIMITE_ENTRADAS) {
    const [indice, camino] = pendientes.pop()
    const entrada = crudas[indice]
    if (!entrada || vistas.has(indice)) continue
    vistas.add(indice)
    pendientes.push([entrada.izquierda, camino], [entrada.derecha, camino])
    const ruta = `${camino}${entrada.nombre}`
    if (entrada.tipo === 1) pendientes.push([entrada.hijo, `${ruta}/`])
    if (entrada.tipo === 2) ole.entradas.push({ nombre: entrada.nombre, ruta, tamano: entrada.tamano, leer: () => conTope(entrada) })
  }
  return ole
}

export function descomprimirVba(bytes, inicio = 0) {
  if (bytes[inicio] !== 1) return ''
  const salida = []
  let lugar = inicio + 1
  while (lugar + 2 <= bytes.length && salida.length < 2_000_000) {
    const cabecera = bytes[lugar] | (bytes[lugar + 1] << 8)
    const fin = Math.min(bytes.length, lugar + (cabecera & 0x0fff) + 3)
    if (((cabecera >> 12) & 7) !== 3) break
    lugar += 2
    const comienzo = salida.length
    if (!(cabecera >> 15)) {
      while (lugar < fin) salida.push(bytes[lugar++])
      continue
    }
    while (lugar < fin && salida.length - comienzo < TROZO_VBA) {
      const banderas = bytes[lugar++]
      for (let i = 0; i < 8 && lugar < fin; i += 1) {
        if (!((banderas >> i) & 1)) {
          salida.push(bytes[lugar++])
          continue
        }
        const ficha = bytes[lugar] | (bytes[lugar + 1] << 8)
        lugar += 2
        const escrito = salida.length - comienzo
        const bits = Math.max(4, Math.ceil(Math.log2(Math.max(1, escrito))))
        const largo = (ficha & (0xffff >> bits)) + 3
        const salto = (ficha >> (16 - bits)) + 1
        if (salto > salida.length) return new TextDecoder('windows-1252').decode(Uint8Array.from(salida))
        for (let k = 0; k < largo && salida.length - comienzo < TROZO_VBA; k += 1) salida.push(salida[salida.length - salto])
      }
    }
    lugar = fin
  }
  return new TextDecoder('windows-1252').decode(Uint8Array.from(salida))
}

const ATRIBUTO = [0x00, 0x41, 0x74, 0x74, 0x72, 0x69, 0x62, 0x75, 0x74]

export function codigoDeMacros(ole) {
  const codigo = []
  let queda = LIMITE_CODIGO
  for (const entrada of ole?.entradas ?? []) {
    if (queda <= 0) break
    if (entrada.tamano > 5_000_000 || !/(?:^|\/)VBA\//i.test(entrada.ruta) || /^(?:dir|_VBA_PROJECT|__SRP_\d+)$/i.test(entrada.nombre)) continue
    const bytes = entrada.leer()
    for (let i = bytes.indexOf(0x41); i > 2; i = bytes.indexOf(0x41, i + 1)) {
      if (!ATRIBUTO.every((byte, indice) => bytes[i - 1 + indice] === byte)) continue
      const texto = descomprimirVba(bytes, i - 4)
      if (texto) codigo.push(texto)
      queda -= texto.length
      break
    }
  }
  return codigo.join('\n').replace(/^Attribute VB_.*$/gm, '').trim()
}

export function tieneMacros(ole) {
  return Boolean(ole?.entradas.some((entrada) => /(?:^|\/)VBA\/(?:dir|_VBA_PROJECT)$/i.test(entrada.ruta)))
}
