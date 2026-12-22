import { parteDelAncho } from './anchosDeLetra.js'
import { marcasDeEvidencias } from './marcasVista.js'
import { vistaDelEnlace } from './vistaEnlaces.js'

const CAJAS_POR_PAGINA = 24
const HOJA_ENTERA = 0.55
const MISMA_COLUMNA = 0.03
const ALTO_NUMERO = 0.075
const ANCHO_LETRA = 7.5
const HOJA_CHICA = 340

function recortar(pieza, desde, hasta) {
  const inicio = parteDelAncho(pieza.texto, desde - pieza.desde, pieza)
  const fin = parteDelAncho(pieza.texto, hasta - pieza.desde, pieza)
  return { x: pieza.x + pieza.w * inicio, y: pieza.y, w: pieza.w * (fin - inicio), h: pieza.h }
}

function mismoRenglon(a, b) {
  const comun = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y)
  return comun > Math.min(a.h, b.h) * 0.5
}

export function juntarRenglones(cajas) {
  const renglones = []
  for (const caja of [...cajas].sort((a, b) => a.y - b.y || a.x - b.x)) {
    const renglon = renglones.find((otro) => mismoRenglon(otro, caja) && caja.x - (otro.x + otro.w) < 0.06 && otro.x - (caja.x + caja.w) < 0.06)
    if (!renglon) {
      renglones.push({ ...caja })
      continue
    }
    const derecha = Math.max(renglon.x + renglon.w, caja.x + caja.w)
    const abajo = Math.max(renglon.y + renglon.h, caja.y + caja.h)
    renglon.x = Math.min(renglon.x, caja.x)
    renglon.y = Math.min(renglon.y, caja.y)
    renglon.w = derecha - renglon.x
    renglon.h = abajo - renglon.y
  }
  return renglones
}

function inicioDelRenglon(piezas, zona) {
  const vecinas = piezas.filter((pieza) => pieza.x < zona.x && mismoRenglon(pieza, zona)).sort((a, b) => b.x - a.x)
  let inicio = zona.x
  for (const pieza of vecinas) if (inicio - (pieza.x + pieza.w) < MISMA_COLUMNA) inicio = Math.min(inicio, pieza.x)
  return inicio
}

export function numerosAlMargen(zonas, piezas = [], proporcion = 1) {
  const conNumero = zonas
    .filter((zona) => zona.numero && !zona.entera)
    .map((zona) => ({ zona, margen: inicioDelRenglon(piezas, zona), medio: zona.y + zona.h / 2 }))
    .sort((a, b) => a.medio - b.medio || a.zona.x - b.zona.x)
  const grupos = []
  for (const uno of conNumero) {
    const grupo = grupos.find((otro) => uno.medio - otro.at(-1).medio < ALTO_NUMERO * proporcion && Math.abs(uno.margen - otro.at(-1).margen) < ALTO_NUMERO)
    if (grupo) grupo.push(uno)
    else grupos.push([uno])
  }
  const lugares = new Map()
  for (const grupo of grupos) {
    const centro = grupo.reduce((suma, uno) => suma + uno.medio, 0) / grupo.length
    grupo.forEach(({ zona, margen, medio }, indice) => lugares.set(zona, { margen, turno: indice - (grupo.length - 1) / 2, lejos: (medio - centro) / zona.h }))
  }
  return zonas.map((zona) => (lugares.has(zona) ? { ...zona, ...lugares.get(zona) } : zona))
}

export function cartelAlLado(zona, piezas = []) {
  if (!zona.host || zona.entera) return false
  const derecha = zona.x + zona.w
  if (1 - derecha < (zona.host.length * ANCHO_LETRA + 28) / HOJA_CHICA) return false
  return !piezas.some((pieza) => pieza.x + pieza.w > derecha + 0.01 && mismoRenglon(pieza, zona))
}

function deTexto(pagina, resultado, numeros) {
  return marcasDeEvidencias(resultado.evidencias, numeros).flatMap((marca) => {
    const cajas = juntarRenglones(
      pagina.piezas.filter((pieza) => pieza.hasta > marca.desde && pieza.desde < marca.hasta).map((pieza) => recortar(pieza, marca.desde, marca.hasta)),
    )
    return cajas.map((caja, indice) => ({ tipo: 'texto', nivel: resultado.nivel === 'rojo' ? 'rojo' : 'amarillo', numero: indice === 0 ? marca.numero : null, ...caja }))
  })
}

function deLugares(lugares, tipo, resultado, numeros, vistos) {
  return lugares.flatMap(({ url, texto, x, y, w, h }) => {
    const vista = vistaDelEnlace(url ?? texto, resultado, numeros)
    if (!vista) return []
    const clave = `${tipo}|${vista.host}`
    const repetido = vistos.has(clave)
    vistos.add(clave)
    return [{ tipo, nivel: vista.nivel, numero: repetido ? null : vista.numero, host: repetido ? null : vista.host, entera: w * h >= HOJA_ENTERA, x, y, w, h }]
  })
}

function cadaNumeroUnaVez(zonas) {
  const puestos = new Set()
  const repetidas = new Set()
  for (const zona of [...zonas].sort((a, b) => a.y - b.y || a.x - b.x)) {
    if (puestos.has(zona.numero)) repetidas.add(zona)
    puestos.add(zona.numero)
  }
  return zonas.map((zona) => (zona.numero && repetidas.has(zona) ? { ...zona, numero: null } : zona))
}

export function zonasDePagina(pagina, resultado, numeros = new Map()) {
  const vistos = new Set()
  const enlaces = deLugares(pagina.enlaces ?? [], 'enlace', resultado, numeros, vistos)
  const codigos = deLugares(pagina.codigos ?? [], 'qr', resultado, numeros, vistos)
  const zonas = [...enlaces, ...codigos, ...deTexto(pagina, resultado, numeros)].filter((zona) => zona.w > 0.002 && zona.h > 0.002)
  return numerosAlMargen(cadaNumeroUnaVez(zonas.slice(0, CAJAS_POR_PAGINA)), pagina.piezas, pagina.ancho / pagina.alto).map((zona) =>
    cartelAlLado(zona, pagina.piezas) ? { ...zona, alLado: true } : zona,
  )
}

export function hojasDeVista(resultado, numeros) {
  const { lista = [], total = 0 } = resultado?.paginas ?? {}
  const hojas = lista
    .filter((pagina) => pagina.imagen)
    .map((pagina) => ({ numero: pagina.numero, imagen: pagina.imagen, ancho: pagina.ancho, alto: pagina.alto, zonas: zonasDePagina(pagina, resultado, numeros) }))
  return { hojas, total, faltan: Math.max(0, total - hojas.length) }
}
