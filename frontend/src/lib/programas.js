import { leerOrdenes, textosDelBinario } from './ordenes.js'
import { lector } from './zip.js'

const EMPAQUETADORES = /^(?:upx\d|\.?vmp\d|\.themida|\.winlice|\.aspack|\.adata|\.petite|\.nsp\d|\.mpress\d|\.enigma\d|pec\d|\.boom)/i

function entropia(bytes) {
  const paso = Math.max(1, Math.floor(bytes.length / 60_000))
  const cuenta = new Uint32Array(256)
  let total = 0
  for (let i = 0; i < bytes.length; i += paso) {
    cuenta[bytes[i]] += 1
    total += 1
  }
  if (!total) return 0
  let suma = 0
  for (const veces of cuenta) if (veces) suma -= (veces / total) * Math.log2(veces / total)
  return suma
}

export function leerPrograma(bytes) {
  const leer = lector(bytes)
  const pe = leer.u32(0x3c)
  if (leer.u32(pe) !== 0x4550) return null
  const secciones = leer.u16(pe + 6)
  const opcional = pe + 24
  const de64 = leer.u16(opcional) === 0x20b
  const tablas = opcional + (de64 ? 112 : 96)
  const inicioSecciones = opcional + leer.u16(pe + 20)
  const lista = []
  for (let i = 0; i < Math.min(secciones, 60); i += 1) {
    const lugar = inicioSecciones + i * 40
    const nombre = new TextDecoder('windows-1252').decode(bytes.subarray(lugar, lugar + 8)).replace(/\0.*$/s, '')
    const largo = leer.u32(lugar + 16)
    const desde = leer.u32(lugar + 20)
    lista.push({ nombre, largo, entropia: largo > 4096 && desde < bytes.length ? entropia(bytes.subarray(desde, desde + largo)) : 0, ejecutable: Boolean(leer.u32(lugar + 36) & 0x20000000) })
  }
  return {
    firmado: leer.u32(tablas + 32) > 0 && leer.u32(tablas + 36) > 0,
    punto: leer.u32(tablas + 112) > 0,
    empaquetado: lista.some((seccion) => EMPAQUETADORES.test(seccion.nombre)) || lista.some((seccion) => seccion.ejecutable && seccion.entropia > 7.2),
  }
}

export function senalesDePrograma(bytes, id) {
  const senales = []
  const datos = id === 'exe' || id === 'dll' ? leerPrograma(bytes) : null
  if (datos && !datos.firmado) {
    senales.push({ id: 'arc_sin_firma', grupo: 'arc_firma', peso: 15, fuerza: 'media', texto: 'No trae firma: no se puede saber quién lo hizo.' })
  }
  if (datos?.empaquetado) {
    senales.push({ id: 'arc_empaquetado', grupo: 'arc_esconde', peso: 15, fuerza: 'media', texto: 'Viene empaquetado de una forma que esconde lo que hace.' })
  }
  for (const orden of leerOrdenes(textosDelBinario(bytes))) {
    if (!['defensas', 'roba', 'bot'].includes(orden.id)) continue
    senales.push({ id: `arc_orden_${orden.id}`, grupo: `arc_${orden.id}`, peso: orden.peso, fuerza: orden.fuerza, texto: orden.texto })
  }
  return senales
}
