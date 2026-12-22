import { bytesALatin, latinABytes } from './correoMime.js'
import { inflar } from './inflar.js'

const BLANCO = new Set(['\0', '\t', '\n', '\f', '\r', ' '])
const LIMITE = new Set(['(', ')', '<', '>', '[', ']', '{', '}', '/', '%'])
const LIMITE_OBJETOS = 60_000
const LIMITE_INFLADO = 60_000_000
const NIVELES = 40

class Texto {
  constructor(valor) {
    this.valor = valor
  }
}

class Referencia {
  constructor(numero) {
    this.numero = numero
  }
}

export const esTexto = (valor) => valor instanceof Texto
export const esReferencia = (valor) => valor instanceof Referencia
export const esDiccionario = (valor) => valor instanceof Map

export function textoDePdf(valor) {
  const crudo = valor instanceof Texto ? valor.valor : String(valor ?? '')
  if (crudo.startsWith('\u00fe\u00ff')) return new TextDecoder('utf-16be').decode(latinABytes(crudo.slice(2)))
  if (crudo.startsWith('\u00ff\u00fe')) return new TextDecoder('utf-16le').decode(latinABytes(crudo.slice(2)))
  if (crudo.startsWith('\u00ef\u00bb\u00bf')) return new TextDecoder('utf-8').decode(latinABytes(crudo.slice(3)))
  return crudo
}

function crearLector(fuente, disfrazados) {
  let lugar = 0
  const saltar = () => {
    while (lugar < fuente.length) {
      if (BLANCO.has(fuente[lugar])) lugar += 1
      else if (fuente[lugar] === '%') {
        while (lugar < fuente.length && fuente[lugar] !== '\n' && fuente[lugar] !== '\r') lugar += 1
      } else break
    }
  }
  const nombre = () => {
    let escrito = ''
    lugar += 1
    while (lugar < fuente.length && !BLANCO.has(fuente[lugar]) && !LIMITE.has(fuente[lugar])) escrito += fuente[lugar++]
    if (!escrito.includes('#')) return `/${escrito}`
    const leido = escrito.replace(/#([0-9a-f]{2})/gi, (_, hexa) => String.fromCharCode(Number.parseInt(hexa, 16)))
    if (/#(?:[46][1-9a-f]|[57][0-9a])/i.test(escrito)) disfrazados.add(leido)
    return `/${leido}`
  }
  const literal = () => {
    let nivel = 1
    let texto = ''
    lugar += 1
    while (lugar < fuente.length && nivel > 0) {
      const letra = fuente[lugar++]
      if (letra === '\\') {
        const siguiente = fuente[lugar++]
        if (/[0-7]/.test(siguiente ?? '')) {
          let octal = siguiente
          while (octal.length < 3 && /[0-7]/.test(fuente[lugar] ?? '')) octal += fuente[lugar++]
          texto += String.fromCharCode(Number.parseInt(octal, 8) & 0xff)
        } else if (siguiente === '\r') {
          if (fuente[lugar] === '\n') lugar += 1
        } else if (siguiente !== '\n') texto += { n: '\n', r: '\r', t: '\t', b: '\b', f: '\f' }[siguiente] ?? siguiente ?? ''
      } else {
        if (letra === '(') nivel += 1
        if (letra === ')') nivel -= 1
        if (nivel > 0) texto += letra
      }
    }
    return new Texto(texto)
  }
  const hexadecimal = () => {
    const fin = fuente.indexOf('>', lugar)
    const digitos = fuente.slice(lugar + 1, fin === -1 ? fuente.length : fin).replace(/[^0-9a-f]/gi, '')
    lugar = fin === -1 ? fuente.length : fin + 1
    let texto = ''
    for (let i = 0; i < digitos.length; i += 2) texto += String.fromCharCode(Number.parseInt((digitos.slice(i, i + 2) + '0').slice(0, 2), 16))
    return new Texto(texto)
  }
  const valor = (nivel = 0) => {
    saltar()
    const letra = fuente[lugar]
    if (letra === undefined || nivel > NIVELES) return undefined
    if (letra === '/') return nombre()
    if (letra === '(') return literal()
    if (letra === '<' && fuente[lugar + 1] === '<') {
      lugar += 2
      const mapa = new Map()
      for (;;) {
        saltar()
        if (lugar >= fuente.length) return mapa
        if (fuente[lugar] === '>') {
          lugar += fuente[lugar + 1] === '>' ? 2 : 1
          return mapa
        }
        if (fuente[lugar] !== '/') {
          const antes = lugar
          if (valor(nivel + 1) === undefined || lugar === antes) return mapa
          continue
        }
        const clave = nombre().slice(1)
        saltar()
        if (fuente[lugar] === '>') {
          mapa.set(clave, null)
          continue
        }
        const leido = valor(nivel + 1)
        if (leido === undefined) return mapa
        mapa.set(clave, leido)
      }
    }
    if (letra === '<') return hexadecimal()
    if (letra === '[') {
      lugar += 1
      const lista = []
      for (;;) {
        saltar()
        if (lugar >= fuente.length) return lista
        if (fuente[lugar] === ']') {
          lugar += 1
          return lista
        }
        const antes = lugar
        const leido = valor(nivel + 1)
        if (leido === undefined || lugar === antes) return lista
        if (lista.length < 100_000) lista.push(leido)
      }
    }
    const resto = fuente.slice(lugar, lugar + 40)
    const referencia = resto.match(/^(\d{1,10})[\0\t\n\f\r ]+(\d{1,5})[\0\t\n\f\r ]+R(?![A-Za-z0-9])/)
    if (referencia) {
      lugar += referencia[0].length
      return new Referencia(Number(referencia[1]))
    }
    const numero = resto.match(/^[+-]?(?:\d+\.?\d*|\.\d+)/)
    if (numero) {
      lugar += numero[0].length
      return Number(numero[0])
    }
    const palabra = resto.match(/^[A-Za-z]+/)
    if (!palabra) return undefined
    lugar += palabra[0].length
    return { true: true, false: false, null: null }[palabra[0]] ?? null
  }
  return {
    valor,
    en: (posicion) => {
      lugar = posicion
      return valor()
    },
    get lugar() {
      return lugar
    },
    saltar,
  }
}

function deAscii85(texto) {
  const bytes = []
  let grupo = []
  for (const letra of texto.replace(/^<~/, '')) {
    if (letra === '~') break
    if (letra === 'z' && !grupo.length) {
      bytes.push(0, 0, 0, 0)
      continue
    }
    const codigo = letra.charCodeAt(0) - 33
    if (codigo < 0 || codigo > 84) continue
    grupo.push(codigo)
    if (grupo.length === 5) {
      const numero = grupo.reduce((total, cifra) => total * 85 + cifra, 0)
      bytes.push((numero >>> 24) & 255, (numero >>> 16) & 255, (numero >>> 8) & 255, numero & 255)
      grupo = []
    }
  }
  if (grupo.length > 1) {
    const faltan = 5 - grupo.length
    const numero = [...grupo, ...Array(faltan).fill(84)].reduce((total, cifra) => total * 85 + cifra, 0)
    bytes.push(...[(numero >>> 24) & 255, (numero >>> 16) & 255, (numero >>> 8) & 255, numero & 255].slice(0, 4 - faltan))
  }
  return Uint8Array.from(bytes)
}

function sinPredictor(datos, columnas) {
  const paso = columnas + 1
  const filas = Math.floor(datos.length / paso)
  const salida = new Uint8Array(filas * columnas)
  for (let fila = 0; fila < filas; fila += 1) {
    const modo = datos[fila * paso]
    for (let i = 0; i < columnas; i += 1) {
      const crudo = datos[fila * paso + 1 + i]
      const arriba = fila ? salida[(fila - 1) * columnas + i] : 0
      const izquierda = i ? salida[fila * columnas + i - 1] : 0
      salida[fila * columnas + i] = (crudo + (modo === 2 ? arriba : modo === 1 ? izquierda : modo === 3 ? (arriba + izquierda) >> 1 : 0)) & 255
    }
  }
  return salida
}

export function abrirPdf(entrada) {
  const bytes = entrada instanceof Uint8Array ? entrada : new Uint8Array(entrada)
  const fuente = bytesALatin(bytes)
  const disfrazados = new Set()
  const lector = crearLector(fuente, disfrazados)
  const objetos = new Map()
  const todos = []
  let inflado = 0

  const resolver = (valor, nivel = 0) => (valor instanceof Referencia && nivel < 20 ? resolver(objetos.get(valor.numero)?.valor, nivel + 1) : valor)
  const campo = (mapa, clave) => (mapa instanceof Map ? resolver(mapa.get(clave)) : undefined)

  for (const hallado of fuente.matchAll(/(?<![\d])(\d{1,10})[\0\t\n\f\r ]+(\d{1,5})[\0\t\n\f\r ]+obj(?![a-z])/g)) {
    if (todos.length >= LIMITE_OBJETOS) break
    const valor = lector.en(hallado.index + hallado[0].length)
    lector.saltar()
    const objeto = { numero: Number(hallado[1]), valor, lugar: hallado.index }
    if (valor instanceof Map && fuente.startsWith('stream', lector.lugar)) {
      let inicio = lector.lugar + 6
      if (fuente[inicio] === '\r') inicio += 1
      if (fuente[inicio] === '\n') inicio += 1
      objeto.inicio = inicio
    }
    objetos.set(objeto.numero, objeto)
    todos.push(objeto)
  }

  const datosDe = (objeto, { limite = 8_000_000 } = {}) => {
    if (!objeto || objeto.inicio === undefined) return null
    const largo = campo(objeto.valor, 'Length')
    let fin = Number.isInteger(largo) ? objeto.inicio + largo : -1
    if (fin < 0 || !/^[\0\t\n\f\r ]*endstream/.test(fuente.slice(fin, fin + 20))) {
      fin = fuente.indexOf('endstream', objeto.inicio)
      if (fin === -1) fin = fuente.length
    }
    let datos = bytes.subarray(objeto.inicio, fin)
    const lista = (valor) => (Array.isArray(valor) ? valor.map((uno) => resolver(uno)) : valor === undefined || valor === null ? [] : [valor])
    const filtros = lista(campo(objeto.valor, 'Filter') ?? campo(objeto.valor, 'F'))
    const parametros = lista(campo(objeto.valor, 'DecodeParms') ?? campo(objeto.valor, 'DP'))
    for (const [indice, filtro] of filtros.entries()) {
      if (filtro === '/FlateDecode' || filtro === '/Fl') {
        if (inflado > LIMITE_INFLADO) return null
        datos = inflar(datos, { limite }).datos
        inflado += datos.length
        const predictor = campo(parametros[indice], 'Predictor')
        if (predictor >= 10) datos = sinPredictor(datos, campo(parametros[indice], 'Columns') ?? 1)
      } else if (filtro === '/ASCIIHexDecode' || filtro === '/AHx') {
        const digitos = bytesALatin(datos).split('>')[0].replace(/[^0-9a-f]/gi, '')
        datos = Uint8Array.from({ length: Math.floor(digitos.length / 2) }, (_, i) => Number.parseInt(digitos.slice(i * 2, i * 2 + 2), 16))
      } else if (filtro === '/ASCII85Decode' || filtro === '/A85') datos = deAscii85(bytesALatin(datos))
      else return null
    }
    return datos
  }

  const cifrado = /\/Encrypt\b/.test(fuente) && [...fuente.matchAll(/trailer[\0\t\n\f\r ]*(?=<<)/g)].some((hallado) => lector.en(hallado.index + hallado[0].length)?.has?.('Encrypt'))
  const cifradoEnTabla = todos.some((objeto) => objeto.valor instanceof Map && objeto.valor.get('Type') === '/XRef' && objeto.valor.has('Encrypt'))

  if (!cifrado && !cifradoEnTabla) {
    for (const objeto of [...todos]) {
      if (!(objeto.valor instanceof Map) || objeto.valor.get('Type') !== '/ObjStm') continue
      const datos = datosDe(objeto, { limite: 20_000_000 })
      if (!datos) continue
      const texto = bytesALatin(datos)
      const interno = crearLector(texto, disfrazados)
      const cuantos = Math.min(Number(campo(objeto.valor, 'N')) || 0, LIMITE_OBJETOS - todos.length)
      const primero = Number(campo(objeto.valor, 'First')) || 0
      const indices = texto.slice(0, primero).trim().split(/[\0\t\n\f\r ]+/).map(Number)
      for (let i = 0; i < cuantos; i += 1) {
        if (!Number.isInteger(indices[i * 2 + 1])) break
        const nuevo = { numero: indices[i * 2], valor: interno.en(primero + indices[i * 2 + 1]), adentro: true }
        if (!objetos.has(nuevo.numero)) objetos.set(nuevo.numero, nuevo)
        todos.push(nuevo)
      }
    }
  }

  const catalogo = [...objetos.values()].reverse().find((objeto) => objeto.valor instanceof Map && objeto.valor.get('Type') === '/Catalog')?.valor ?? null
  return { bytes, fuente, objetos, todos, resolver, campo, datosDe, catalogo, disfrazados, cifrado: cifrado || cifradoEnTabla }
}
