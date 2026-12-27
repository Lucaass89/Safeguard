const LARGOS = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258]
const EXTRA_LARGO = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0]
const DISTANCIAS = [
  1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577,
]
const EXTRA_DISTANCIA = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13]
const ORDEN = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15]

class Corte extends Error {}

function armarTabla(largos) {
  const cuenta = new Uint16Array(16)
  for (const largo of largos) cuenta[largo] += 1
  cuenta[0] = 0
  const inicio = new Uint16Array(16)
  for (let i = 1; i < 16; i += 1) inicio[i] = inicio[i - 1] + cuenta[i - 1]
  const simbolos = new Uint16Array(largos.length)
  for (let i = 0; i < largos.length; i += 1) if (largos[i]) simbolos[inicio[largos[i]]++] = i
  return { cuenta, simbolos }
}

const FIJA = (() => {
  const largos = new Uint8Array(288)
  largos.fill(8, 0, 144)
  largos.fill(9, 144, 256)
  largos.fill(7, 256, 280)
  largos.fill(8, 280, 288)
  return { letras: armarTabla(largos), saltos: armarTabla(new Uint8Array(30).fill(5)) }
})()

export function tieneCabeceraZlib(bytes) {
  return bytes.length > 2 && (bytes[0] & 0x0f) === 8 && bytes[0] >> 4 <= 7 && ((bytes[0] << 8) | bytes[1]) % 31 === 0 && !(bytes[1] & 0x20)
}

export function inflar(bytes, { limite = 16_000_000, zlib = tieneCabeceraZlib(bytes) } = {}) {
  let salida = new Uint8Array(Math.min(limite, 65_536, Math.max(1024, bytes.length * 4)))
  let largo = 0
  let lugar = zlib ? 2 : 0
  let reserva = 0
  let disponibles = 0
  let completo = false
  let excedido = false

  const bits = (cuantos) => {
    while (disponibles < cuantos) {
      if (lugar >= bytes.length) throw new Corte('se terminó')
      reserva |= bytes[lugar++] << disponibles
      disponibles += 8
    }
    const valor = reserva & ((1 << cuantos) - 1)
    reserva >>>= cuantos
    disponibles -= cuantos
    return valor
  }
  const simbolo = ({ cuenta, simbolos }) => {
    let codigo = 0
    let primero = 0
    let indice = 0
    for (let i = 1; i < 16; i += 1) {
      codigo |= bits(1)
      const cuantos = cuenta[i]
      if (codigo - cuantos < primero) return simbolos[indice + (codigo - primero)]
      indice += cuantos
      primero = (primero + cuantos) << 1
      codigo <<= 1
    }
    throw new Corte('código inválido')
  }
  const reservar = (cuantos) => {
    if (largo + cuantos > limite) {
      excedido = true
      throw new Corte('límite')
    }
    if (largo + cuantos <= salida.length) return
    const mayor = new Uint8Array(Math.min(limite, Math.max(largo + cuantos, salida.length * 2)))
    mayor.set(salida.subarray(0, largo))
    salida = mayor
  }

  try {
    let final = 0
    while (!final) {
      final = bits(1)
      const tipo = bits(2)
      if (tipo === 0) {
        reserva = 0
        disponibles = 0
        const cuantos = bytes[lugar] | (bytes[lugar + 1] << 8)
        lugar += 4
        const hay = Math.min(cuantos, bytes.length - lugar)
        if (!(hay >= 0)) throw new Corte('se terminó')
        reservar(hay)
        salida.set(bytes.subarray(lugar, lugar + hay), largo)
        largo += hay
        lugar += hay
        if (hay < cuantos) throw new Corte('se terminó')
        continue
      }
      if (tipo === 3) throw new Corte('bloque inválido')
      let { letras, saltos } = FIJA
      if (tipo === 2) {
        const cantidadLetras = bits(5) + 257
        const cantidadSaltos = bits(5) + 1
        const cantidadCodigos = bits(4) + 4
        const cortos = new Uint8Array(19)
        for (let i = 0; i < cantidadCodigos; i += 1) cortos[ORDEN[i]] = bits(3)
        const tabla = armarTabla(cortos)
        const largos = new Uint8Array(cantidadLetras + cantidadSaltos)
        let i = 0
        while (i < largos.length) {
          const leido = simbolo(tabla)
          if (leido < 16) largos[i++] = leido
          else {
            const anterior = leido === 16 ? largos[i - 1] : 0
            let veces = leido === 16 ? 3 + bits(2) : leido === 17 ? 3 + bits(3) : 11 + bits(7)
            while (veces-- && i < largos.length) largos[i++] = anterior
          }
        }
        letras = armarTabla(largos.subarray(0, cantidadLetras))
        saltos = armarTabla(largos.subarray(cantidadLetras))
      }
      for (;;) {
        const leido = simbolo(letras)
        if (leido === 256) break
        if (leido < 256) {
          if (largo >= salida.length) reservar(1)
          salida[largo++] = leido
          continue
        }
        const cual = leido - 257
        if (cual > 28) throw new Corte('largo inválido')
        const copia = LARGOS[cual] + bits(EXTRA_LARGO[cual])
        const salto = simbolo(saltos)
        if (salto > 29) throw new Corte('distancia inválida')
        const distancia = DISTANCIAS[salto] + bits(EXTRA_DISTANCIA[salto])
        if (distancia > largo) throw new Corte('distancia inválida')
        reservar(copia)
        for (let i = 0; i < copia; i += 1, largo += 1) salida[largo] = salida[largo - distancia]
      }
    }
    completo = true
  } catch (error) {
    if (!(error instanceof Corte)) throw error
  }
  return { datos: salida.subarray(0, largo), completo, excedido }
}
