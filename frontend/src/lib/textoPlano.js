import { HOMO } from './enlace.js'
import { tramosDeCorreo, tramosDeEnlace } from './enlacesTexto.js'

const INVISIBLE = /\p{Default_Ignorable_Code_Point}/u
const TAPADO = /[\u202d\u202e]|(?<=\p{L})[\u00ad\u180e\u200b-\u200d\u2060-\u2064\ufeff]+(?=\p{L})/u
const CIFRAS = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a' }
const ABREVIATURA = /(?<![a-z0-9])(?:sr|sra|srta|dr|dra|lic|ing|ud|uds|vd|av|nro|num|art|tel|cel|int|depto|dpto|admin|atte|aprox|ej|etc|pag|esq|prof|cia)$/

export const MARCA_ENLACE = '~'
export const MARCA_CORREO = '¦'

function unirLetrasSueltas(letras) {
  const texto = letras.map((letra) => letra.c).join('')
  const quitar = new Set()
  for (const hallado of texto.matchAll(/(?<![a-z0-9])[a-z](?:[ .\-_*·][a-z]){4,}(?![a-z0-9])/g)) {
    for (let i = hallado.index + 1; i < hallado.index + hallado[0].length; i += 2) quitar.add(i)
  }
  return quitar.size ? letras.filter((_, indice) => !quitar.has(indice)) : letras
}

function leerCifrasComoLetras(letras) {
  const esLetra = (indice) => /[a-z]/.test(letras[indice]?.c ?? '')
  const corta = (indice) => !/[a-z0-9]/.test(letras[indice]?.c ?? '')
  return letras.map((letra, indice) => {
    const leida = CIFRAS[letra.c]
    if (!leida || !esLetra(indice - 1)) return letra
    const alFinal = letra.c === '0' && esLetra(indice - 2) && esLetra(indice - 3) && corta(indice + 1)
    if (!esLetra(indice + 1) && !alFinal) return letra
    return { ...letra, c: leida, disfraz: letra.c !== '@' }
  })
}

const SON_REPETIDAS = 3

function sinRepetidas(letras) {
  return letras.filter((letra, indice) => {
    if (!/[a-z]/.test(letra.c) || letras[indice - 1]?.c !== letra.c) return true
    let largo = 1
    for (let i = indice - 1; largo < SON_REPETIDAS && letras[i]?.c === letra.c; i -= 1) largo += 1
    for (let i = indice + 1; largo < SON_REPETIDAS && letras[i]?.c === letra.c; i += 1) largo += 1
    return largo < SON_REPETIDAS
  })
}

function puntosQueNoCortan(letras) {
  return letras.map((letra, indice) => {
    if (letra.c !== '.') return letra
    if (/\d/.test(letras[indice - 1]?.c ?? '') && /\d/.test(letras[indice + 1]?.c ?? '')) return { ...letra, c: ',' }
    const antes = letras.slice(Math.max(0, indice - 8), indice).map((otra) => otra.c).join('')
    return ABREVIATURA.test(antes) ? { ...letra, c: ' ' } : letra
  })
}

const PARECIDOS = { '“': '"', '”': '"', '«': '"', '»': '"', '‘': "'", '’': "'", '–': '-', '—': '-', '…': '.', '¿': ' ', '¡': ' ', '~': '-', '¦': ' ' }

const esAlfanumerico = (c) => /[a-z0-9]/.test(c ?? '')

function sinFormato(letras) {
  return letras.filter((letra, indice) => {
    if (letra.c === '"') return false
    if (letra.c !== '*' && letra.c !== '_') return true
    const antes = letras[indice - 1]?.c
    const despues = letras[indice + 1]?.c
    if (/[\d*#]/.test(antes ?? '') || /[\d*#]/.test(despues ?? '')) return true
    return esAlfanumerico(antes) && esAlfanumerico(despues)
  })
}

function unirRenglones(letras) {
  const blanco = (c) => c === ' ' || c === '\n'
  const salida = []
  for (let i = 0; i < letras.length; i += 1) {
    if (!blanco(letras[i].c)) {
      salida.push(letras[i])
      continue
    }
    let fin = i
    let saltos = 0
    while (fin < letras.length && blanco(letras[fin].c)) {
      if (letras[fin].c === '\n') saltos += 1
      fin += 1
    }
    const lista = saltos > 0 && /[-•*·>\d]/.test(letras[fin]?.c ?? '')
    salida.push({ c: saltos > 1 || lista ? '\n' : ' ', desde: letras[i].desde, hasta: letras[fin - 1].hasta })
    i = fin - 1
  }
  return salida
}

function palabrasDisfrazadas(letras) {
  const palabras = []
  let actual = null
  for (const letra of letras) {
    if (/[a-z0-9]/.test(letra.c)) {
      actual ??= { texto: '', desde: letra.desde, disfraz: false }
      actual.texto += letra.c
      actual.hasta = letra.hasta
      actual.disfraz ||= Boolean(letra.disfraz)
    } else {
      if (actual?.disfraz) palabras.push(actual)
      actual = null
    }
  }
  if (actual?.disfraz) palabras.push(actual)
  return palabras.map(({ texto, desde, hasta }) => ({ texto, desde, hasta }))
}

export function aplanar(texto) {
  const fuente = String(texto ?? '')
  const enlaces = tramosDeEnlace(fuente)
  const fijos = [
    ...enlaces.map((tramo) => ({ ...tramo, c: MARCA_ENLACE })),
    ...tramosDeCorreo(fuente).map((tramo) => ({ ...tramo, c: MARCA_CORREO })),
  ].sort((a, b) => a.desde - b.desde)
  let letras = []
  let siguiente = 0
  let i = 0
  while (i < fuente.length) {
    const fijo = fijos[siguiente]
    if (fijo && i >= fijo.desde) {
      letras.push({ c: fijo.c, desde: fijo.desde, hasta: fijo.hasta })
      i = Math.max(i + 1, fijo.hasta)
      siguiente += 1
      continue
    }
    const simbolo = String.fromCodePoint(fuente.codePointAt(i))
    const hasta = i + simbolo.length
    if (/[\p{Extended_Pictographic}\p{Emoji_Modifier}\p{Regional_Indicator}]/u.test(simbolo)) {
      letras.push({ c: ' ', desde: i, hasta })
    } else if (!INVISIBLE.test(simbolo)) {
      const base = PARECIDOS[simbolo] ?? simbolo.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase()
      for (const unidad of base.split('')) {
        const c = /\s/.test(unidad) && unidad !== '\n' ? ' ' : (HOMO[unidad] ?? PARECIDOS[unidad] ?? unidad)
        letras.push({ c, desde: i, hasta })
      }
    }
    i = hasta
  }
  letras = unirRenglones(sinFormato(puntosQueNoCortan(sinRepetidas(leerCifrasComoLetras(unirLetrasSueltas(letras))))))
  return {
    texto: fuente,
    plano: letras.map((letra) => letra.c).join(''),
    desde: letras.map((letra) => letra.desde),
    hasta: letras.map((letra) => letra.hasta),
    enlaces,
    disfrazadas: palabrasDisfrazadas(letras),
    invisibles: TAPADO.test(fuente),
  }
}

export function tramoOriginal(aplanado, inicio, fin) {
  if (fin <= inicio || !aplanado.desde.length) return null
  const ultimo = Math.min(fin, aplanado.desde.length) - 1
  if (inicio > ultimo) return null
  return { desde: aplanado.desde[inicio], hasta: aplanado.hasta[ultimo] }
}

const CORTE = /[.!?;]+(?=\s|$|["')\]])|\n/g

export function oracionEn(plano, posicion) {
  let inicio = 0
  let fin = plano.length
  for (const corte of plano.matchAll(CORTE)) {
    const termina = corte.index + corte[0].length
    if (termina <= posicion) inicio = termina
    else if (corte.index >= posicion) {
      fin = corte.index
      break
    }
  }
  return { inicio, fin, texto: plano.slice(inicio, fin) }
}
