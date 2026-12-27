const RELLENO = Uint8Array.from([
  0x28, 0xbf, 0x4e, 0x5e, 0x4e, 0x75, 0x8a, 0x41, 0x64, 0x00, 0x4e, 0x56, 0xff, 0xfa, 0x01, 0x08, 0x2e, 0x2e, 0x00, 0xb6, 0xd0, 0x68, 0x3e, 0x80, 0x2f, 0x0c, 0xa9, 0xfe, 0x64, 0x53, 0x69, 0x7a,
])
const NADA = new Uint8Array()

const izquierda = (valor, lugares) => (valor << lugares) | (valor >>> (32 - lugares))
const derecha = (valor, lugares) => (valor >>> lugares) | (valor << (32 - lugares))
const iguales = (uno, otro) => uno.length === otro.length && uno.every((byte, indice) => byte === otro[indice])

export function unir(...partes) {
  const salida = new Uint8Array(partes.reduce((total, parte) => total + parte.length, 0))
  let lugar = 0
  for (const parte of partes) {
    salida.set(parte, lugar)
    lugar += parte.length
  }
  return salida
}

function completar(datos, bloque, largoEscrito, alReves) {
  const total = Math.ceil((datos.length + 1 + largoEscrito) / bloque) * bloque
  const salida = new Uint8Array(total)
  salida.set(datos)
  salida[datos.length] = 0x80
  const vista = new DataView(salida.buffer)
  const bits = datos.length * 8
  vista.setUint32(total - (alReves ? 8 : 4), bits >>> 0, alReves)
  vista.setUint32(total - (alReves ? 4 : 8), Math.floor(bits / 2 ** 32), alReves)
  return vista
}

const SENOS = Int32Array.from({ length: 64 }, (_, indice) => Math.floor(Math.abs(Math.sin(indice + 1)) * 2 ** 32))
const GIROS = [7, 12, 17, 22, 5, 9, 14, 20, 4, 11, 16, 23, 6, 10, 15, 21]

export function md5(datos) {
  const vista = completar(datos, 64, 8, true)
  const estado = Int32Array.of(0x67452301, 0xefcdab89, 0x98badcfe, 0x10325476)
  for (let base = 0; base < vista.byteLength; base += 64) {
    let [a, b, c, d] = estado
    for (let i = 0; i < 64; i += 1) {
      const vuelta = i >> 4
      const mezcla = [(b & c) | (~b & d), (d & b) | (~d & c), b ^ c ^ d, c ^ (b | ~d)][vuelta]
      const lugar = [i, 5 * i + 1, 3 * i + 5, 7 * i][vuelta] & 15
      const suma = (a + mezcla + SENOS[i] + vista.getInt32(base + lugar * 4, true)) | 0
      a = d
      d = c
      c = b
      b = (b + izquierda(suma, GIROS[vuelta * 4 + (i & 3)])) | 0
    }
    estado[0] += a
    estado[1] += b
    estado[2] += c
    estado[3] += d
  }
  return new Uint8Array(estado.buffer)
}

function primos(cuantos) {
  const lista = []
  for (let numero = 2; lista.length < cuantos; numero += 1) if (lista.every((primo) => numero % primo)) lista.push(numero)
  return lista
}

function raizEntera(numero, grado) {
  let desde = 0n
  let hasta = numero
  while (desde < hasta) {
    const medio = (desde + hasta + 1n) >> 1n
    if (medio ** grado <= numero) desde = medio
    else hasta = medio - 1n
  }
  return desde
}

const PRIMOS = primos(80)
const fraccion = (primo, grado) => BigInt.asUintN(64, raizEntera(BigInt(primo) << (64n * grado), grado))
const K512 = PRIMOS.map((primo) => fraccion(primo, 3n))
const INICIO_512 = PRIMOS.slice(0, 8).map((primo) => fraccion(primo, 2n))
const INICIO_384 = PRIMOS.slice(8, 16).map((primo) => fraccion(primo, 2n))
const mitadAlta = (valor) => Number(valor >> 32n)
const K256 = Int32Array.from(K512.slice(0, 64), mitadAlta)
const INICIO_256 = INICIO_512.map(mitadAlta)

export function sha256(datos) {
  const vista = completar(datos, 64, 8, false)
  const estado = Int32Array.from(INICIO_256)
  const w = new Int32Array(64)
  for (let base = 0; base < vista.byteLength; base += 64) {
    for (let i = 0; i < 64; i += 1) {
      const uno = w[i - 15]
      const dos = w[i - 2]
      w[i] = i < 16 ? vista.getInt32(base + i * 4) : w[i - 16] + (derecha(uno, 7) ^ derecha(uno, 18) ^ (uno >>> 3)) + w[i - 7] + (derecha(dos, 17) ^ derecha(dos, 19) ^ (dos >>> 10))
    }
    let [a, b, c, d, e, f, g, h] = estado
    for (let i = 0; i < 64; i += 1) {
      const primero = (h + (derecha(e, 6) ^ derecha(e, 11) ^ derecha(e, 25)) + ((e & f) ^ (~e & g)) + K256[i] + w[i]) | 0
      const segundo = ((derecha(a, 2) ^ derecha(a, 13) ^ derecha(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0
      h = g
      g = f
      f = e
      e = (d + primero) | 0
      d = c
      c = b
      b = a
      a = (primero + segundo) | 0
    }
    for (const [indice, valor] of [a, b, c, d, e, f, g, h].entries()) estado[indice] += valor
  }
  const salida = new DataView(new ArrayBuffer(32))
  estado.forEach((valor, indice) => salida.setInt32(indice * 4, valor))
  return new Uint8Array(salida.buffer)
}

const recorte = (valor) => BigInt.asUintN(64, valor)
const giro64 = (valor, lugares) => (valor >> lugares) | recorte(valor << (64n - lugares))

export function sha512(datos, { corto = false } = {}) {
  const vista = completar(datos, 128, 16, false)
  const estado = [...(corto ? INICIO_384 : INICIO_512)]
  const w = new Array(80)
  for (let base = 0; base < vista.byteLength; base += 128) {
    for (let i = 0; i < 80; i += 1) {
      if (i < 16) w[i] = vista.getBigUint64(base + i * 8)
      else {
        const uno = w[i - 15]
        const dos = w[i - 2]
        w[i] = recorte(w[i - 16] + (giro64(uno, 1n) ^ giro64(uno, 8n) ^ (uno >> 7n)) + w[i - 7] + (giro64(dos, 19n) ^ giro64(dos, 61n) ^ (dos >> 6n)))
      }
    }
    let [a, b, c, d, e, f, g, h] = estado
    for (let i = 0; i < 80; i += 1) {
      const primero = h + (giro64(e, 14n) ^ giro64(e, 18n) ^ giro64(e, 41n)) + (g ^ (e & (f ^ g))) + K512[i] + w[i]
      const segundo = (giro64(a, 28n) ^ giro64(a, 34n) ^ giro64(a, 39n)) + ((a & b) | (c & (a | b)))
      h = g
      g = f
      f = e
      e = recorte(d + primero)
      d = c
      c = b
      b = a
      a = recorte(primero + segundo)
    }
    for (const [indice, valor] of [a, b, c, d, e, f, g, h].entries()) estado[indice] = recorte(estado[indice] + valor)
  }
  const salida = new DataView(new ArrayBuffer(64))
  estado.forEach((valor, indice) => salida.setBigUint64(indice * 8, valor))
  return new Uint8Array(salida.buffer, 0, corto ? 48 : 64)
}

export function rc4(clave, datos) {
  const caja = Uint8Array.from({ length: 256 }, (_, indice) => indice)
  for (let i = 0, j = 0; i < 256; i += 1) {
    j = (j + caja[i] + clave[i % clave.length]) & 255
    ;[caja[i], caja[j]] = [caja[j], caja[i]]
  }
  const salida = new Uint8Array(datos.length)
  for (let lugar = 0, i = 0, j = 0; lugar < datos.length; lugar += 1) {
    i = (i + 1) & 255
    const uno = caja[i]
    j = (j + uno) & 255
    const otro = caja[j]
    caja[i] = otro
    caja[j] = uno
    salida[lugar] = datos[lugar] ^ caja[(uno + otro) & 255]
  }
  return salida
}

const CAJA = new Uint8Array(256)
const INVERSA = new Uint8Array(256)
const IDA = new Int32Array(256)
const VUELTA = new Int32Array(256)

function porGalois(uno, otro) {
  let producto = 0
  for (let a = uno, b = otro; b; b >>= 1) {
    if (b & 1) producto ^= a
    a = (a << 1) ^ (a & 128 ? 0x11b : 0)
  }
  return producto
}

for (let byte = 0; byte < 256; byte += 1) {
  let inverso = byte ? 1 : 0
  for (let veces = 0; veces < 254 && byte; veces += 1) inverso = porGalois(inverso, byte)
  const doble = inverso * 0x101
  const cambiado = (inverso ^ (doble >> 7) ^ (doble >> 6) ^ (doble >> 5) ^ (doble >> 4) ^ 0x63) & 255
  CAJA[byte] = cambiado
  INVERSA[cambiado] = byte
}
for (let byte = 0; byte < 256; byte += 1) {
  const ida = CAJA[byte]
  const vuelta = INVERSA[byte]
  IDA[byte] = (porGalois(ida, 2) << 24) | (ida << 16) | (ida << 8) | porGalois(ida, 3)
  VUELTA[byte] = (porGalois(vuelta, 14) << 24) | (porGalois(vuelta, 9) << 16) | (porGalois(vuelta, 13) << 8) | porGalois(vuelta, 11)
}

const cambiarCada = (palabra) => (CAJA[palabra >>> 24] << 24) | (CAJA[(palabra >>> 16) & 255] << 16) | (CAJA[(palabra >>> 8) & 255] << 8) | CAJA[palabra & 255]

function ampliar(clave) {
  const palabras = clave.length / 4
  const vista = new DataView(clave.buffer, clave.byteOffset, clave.length)
  const salida = new Int32Array(4 * (palabras + 7))
  let constante = 1
  for (let i = 0; i < salida.length; i += 1) {
    if (i < palabras) salida[i] = vista.getInt32(i * 4)
    else {
      let previa = salida[i - 1]
      if (i % palabras === 0) {
        previa = cambiarCada(izquierda(previa, 8)) ^ (constante << 24)
        constante = porGalois(constante, 2)
      } else if (palabras > 6 && i % palabras === 4) previa = cambiarCada(previa)
      salida[i] = salida[i - palabras] ^ previa
    }
  }
  return salida
}

const enTabla = (tabla, a, b, c, d) => tabla[a >>> 24] ^ derecha(tabla[(b >>> 16) & 255], 8) ^ derecha(tabla[(c >>> 8) & 255], 16) ^ derecha(tabla[d & 255], 24)
const enCaja = (caja, a, b, c, d) => (caja[a >>> 24] << 24) | (caja[(b >>> 16) & 255] << 16) | (caja[(c >>> 8) & 255] << 8) | caja[d & 255]

export function cifrarAes(clave, inicio, datos) {
  const claves = ampliar(clave)
  const vista = new DataView(datos.buffer, datos.byteOffset, datos.length)
  const salida = new DataView(new ArrayBuffer(datos.length & ~15))
  const previo = new DataView(inicio.buffer, inicio.byteOffset, 16)
  let [a, b, c, d] = [0, 4, 8, 12].map((lugar) => previo.getInt32(lugar))
  const ultimo = claves.length - 4
  for (let base = 0; base < salida.byteLength; base += 16) {
    a ^= vista.getInt32(base) ^ claves[0]
    b ^= vista.getInt32(base + 4) ^ claves[1]
    c ^= vista.getInt32(base + 8) ^ claves[2]
    d ^= vista.getInt32(base + 12) ^ claves[3]
    for (let i = 4; i < ultimo; i += 4) {
      const [e, f, g] = [enTabla(IDA, a, b, c, d) ^ claves[i], enTabla(IDA, b, c, d, a) ^ claves[i + 1], enTabla(IDA, c, d, a, b) ^ claves[i + 2]]
      d = enTabla(IDA, d, a, b, c) ^ claves[i + 3]
      a = e
      b = f
      c = g
    }
    const [e, f, g] = [enCaja(CAJA, a, b, c, d) ^ claves[ultimo], enCaja(CAJA, b, c, d, a) ^ claves[ultimo + 1], enCaja(CAJA, c, d, a, b) ^ claves[ultimo + 2]]
    d = enCaja(CAJA, d, a, b, c) ^ claves[ultimo + 3]
    a = e
    b = f
    c = g
    salida.setInt32(base, a)
    salida.setInt32(base + 4, b)
    salida.setInt32(base + 8, c)
    salida.setInt32(base + 12, d)
  }
  return new Uint8Array(salida.buffer)
}

export function descifrarAes(clave, inicio, datos) {
  const claves = ampliar(clave)
  const ultimo = claves.length - 4
  const mezclar = (palabra) => VUELTA[CAJA[palabra >>> 24]] ^ derecha(VUELTA[CAJA[(palabra >>> 16) & 255]], 8) ^ derecha(VUELTA[CAJA[(palabra >>> 8) & 255]], 16) ^ derecha(VUELTA[CAJA[palabra & 255]], 24)
  for (let i = 4; i < ultimo; i += 1) claves[i] = mezclar(claves[i])
  const vista = new DataView(datos.buffer, datos.byteOffset, datos.length)
  const salida = new DataView(new ArrayBuffer(datos.length & ~15))
  const previo = new DataView(inicio.buffer, inicio.byteOffset, 16)
  const antes = [0, 4, 8, 12].map((lugar) => previo.getInt32(lugar))
  for (let base = 0; base < salida.byteLength; base += 16) {
    const [w, x, y, z] = [vista.getInt32(base), vista.getInt32(base + 4), vista.getInt32(base + 8), vista.getInt32(base + 12)]
    let a = w ^ claves[ultimo]
    let b = x ^ claves[ultimo + 1]
    let c = y ^ claves[ultimo + 2]
    let d = z ^ claves[ultimo + 3]
    for (let i = ultimo - 4; i > 0; i -= 4) {
      const [e, f, g] = [enTabla(VUELTA, a, d, c, b) ^ claves[i], enTabla(VUELTA, b, a, d, c) ^ claves[i + 1], enTabla(VUELTA, c, b, a, d) ^ claves[i + 2]]
      d = enTabla(VUELTA, d, c, b, a) ^ claves[i + 3]
      a = e
      b = f
      c = g
    }
    salida.setInt32(base, enCaja(INVERSA, a, d, c, b) ^ claves[0] ^ antes[0])
    salida.setInt32(base + 4, enCaja(INVERSA, b, a, d, c) ^ claves[1] ^ antes[1])
    salida.setInt32(base + 8, enCaja(INVERSA, c, b, a, d) ^ claves[2] ^ antes[2])
    salida.setInt32(base + 12, enCaja(INVERSA, d, c, b, a) ^ claves[3] ^ antes[3])
    antes[0] = w
    antes[1] = x
    antes[2] = y
    antes[3] = z
  }
  return new Uint8Array(salida.buffer)
}

function conInicio(clave, datos) {
  if (datos.length < 32) return NADA
  const claro = descifrarAes(clave, datos.subarray(0, 16), datos.subarray(16))
  const sobra = claro[claro.length - 1]
  return sobra > 0 && sobra <= 16 ? claro.subarray(0, claro.length - sobra) : claro
}

function resumenLargo(sal) {
  let clave = sha256(sal)
  for (let vuelta = 0, ultimo = 0; vuelta < 64 || ultimo > vuelta - 32; vuelta += 1) {
    const bloque = new Uint8Array(clave.length * 64)
    for (let i = 0; i < 64; i += 1) bloque.set(clave, i * clave.length)
    const cifrado = cifrarAes(clave.subarray(0, 16), clave.subarray(16, 32), bloque)
    const resto = cifrado.subarray(0, 16).reduce((total, byte) => total + byte, 0) % 3
    clave = resto === 0 ? sha256(cifrado) : sha512(cifrado, { corto: resto === 1 })
    ultimo = cifrado[cifrado.length - 1]
  }
  return clave.subarray(0, 32)
}

function claveNueva({ revision, usuario, claveUsuario }) {
  if (usuario.length < 48 || claveUsuario.length < 32) return null
  const resumir = revision === 5 ? sha256 : resumenLargo
  if (!iguales(resumir(usuario.subarray(32, 40)), usuario.subarray(0, 32))) return null
  return descifrarAes(resumir(usuario.subarray(40, 48)), new Uint8Array(16), claveUsuario.subarray(0, 32))
}

function claveVieja({ revision, largo, usuario, duenio, permisos, id, conDatos }) {
  const cuatro = new Uint8Array(4)
  new DataView(cuatro.buffer).setInt32(0, permisos, true)
  const largoClave = revision === 2 ? 5 : Math.min(16, Math.max(5, largo))
  let clave = md5(unir(RELLENO, duenio.subarray(0, 32), cuatro, id, revision >= 4 && !conDatos ? new Uint8Array(4).fill(255) : NADA)).subarray(0, largoClave)
  if (revision === 2) return iguales(rc4(clave, RELLENO), usuario.subarray(0, 32)) ? clave : null
  for (let vuelta = 0; vuelta < 50; vuelta += 1) clave = md5(clave).subarray(0, largoClave)
  let prueba = md5(unir(RELLENO, id))
  for (let vuelta = 0; vuelta < 20; vuelta += 1) prueba = rc4(clave.map((byte) => byte ^ vuelta), prueba)
  return iguales(prueba, usuario.subarray(0, 16)) ? clave : null
}

export function claveSinContrasena(ficha) {
  return ficha.revision >= 5 ? claveNueva(ficha) : claveVieja(ficha)
}

const SAL_AES = Uint8Array.of(0x73, 0x41, 0x6c, 0x54)

export function descifrar(clave, metodo, { numero, generacion }, datos) {
  if (metodo === 'ninguno') return datos
  if (metodo === 'aes256') return conInicio(clave, datos)
  const lugar = Uint8Array.of(numero, numero >> 8, numero >> 16, generacion, generacion >> 8)
  const propia = md5(unir(clave, lugar, metodo === 'aes' ? SAL_AES : NADA)).subarray(0, Math.min(16, clave.length + 5))
  return metodo === 'aes' ? conInicio(propia, datos) : rc4(propia, datos)
}
