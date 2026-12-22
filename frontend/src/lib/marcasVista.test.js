import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { elegirMarcas, marcasDeEvidencias, numeroDe, numerosDe, partirConMarcas } from './marcasVista.js'

test('numerosDe numera los motivos como se ven en la lista', () => {
  const numeros = numerosDe(['Pide tu clave.', 'Tiene apuro.'])
  assert.equal(numeroDe(numeros, 'Tiene apuro.'), 2)
  assert.equal(numeroDe(numeros, 'Otra cosa.'), null)
  assert.equal(numeroDe(null, 'x'), null)
})

test('un motivo que no se muestra por repetido lleva el número del que quedó', () => {
  const numeros = numerosDe(['Usa el nombre del banco.'], new Map([['Se presenta como el banco.', 'Usa el nombre del banco.'], ['Otra.', 'Algo plegado.']]))
  assert.equal(numeroDe(numeros, 'Se presenta como el banco.'), 1)
  assert.equal(numeroDe(numeros, 'Otra.'), null)
})

test('elegirMarcas no deja dos marcas encimadas y prefiere la más importante', () => {
  const elegidas = elegirMarcas([
    { desde: 0, hasta: 20, numero: 3 },
    { desde: 5, hasta: 12, numero: 1 },
    { desde: 30, hasta: 40, numero: null },
    { desde: 8, hasta: 8, numero: 1 },
  ])
  assert.deepEqual(elegidas.map(({ desde, hasta }) => [desde, hasta]), [[5, 12], [30, 40]])
})

describe('una marca larga con otra adentro', () => {
  const texto = 'Pasame $180.000 urgente porque no me anda el banco'
  const larga = { desde: 7, hasta: texto.length, numero: 1 }
  const corta = { desde: 16, hasta: 23, numero: 3 }
  const vistas = (marcas) => partirConMarcas(texto, elegirMarcas(marcas)).filter((tramo) => tramo.marcado).map((tramo) => [tramo.texto, tramo.numero])

  test('se abre para dejar ver la de adentro, sin espacios sueltos en los bordes', () => {
    assert.deepEqual(vistas([larga, corta]), [['$180.000', 1], ['urgente', 3], ['porque no me anda el banco', 1]])
    assert.equal(partirConMarcas(texto, elegirMarcas([larga, corta])).map((tramo) => tramo.texto).join(''), texto)
  })

  test('queda entera si la de adentro no tiene número, tiene el mismo o es un enlace', () => {
    assert.deepEqual(vistas([larga, { ...corta, numero: null }]).length, 1)
    assert.deepEqual(vistas([larga, { ...corta, numero: 1 }]).length, 1)
    assert.deepEqual(vistas([{ ...larga, enlace: { nivel: 'rojo' } }, corta]).length, 1)
  })

  test('no se parte si no queda nada para marcar', () => {
    assert.deepEqual(vistas([{ desde: 14, hasta: 24, numero: 1 }, corta]), [['0 urgente ', 1]])
  })
})

describe('marcar un texto', () => {
  const texto = 'Pasame tu clave ya, es urgente'
  const evidencias = [
    { desde: 0, hasta: 15, texto: 'Pide tu clave.' },
    { desde: 20, hasta: 30, texto: 'Tiene apuro.' },
  ]
  const numeros = numerosDe(['Pide tu clave.', 'Tiene apuro.'])

  test('parte el texto en tramos que juntos dan el original', () => {
    const tramos = partirConMarcas(texto, marcasDeEvidencias(evidencias, numeros))
    assert.equal(tramos.map((tramo) => tramo.texto).join(''), texto)
    assert.deepEqual(tramos.filter((tramo) => tramo.marcado).map(({ texto: marcado, numero }) => [marcado, numero]), [['Pasame tu clave', 1], ['es urgente', 2]])
  })

  test('se puede pedir solo un pedazo', () => {
    assert.deepEqual(marcasDeEvidencias(evidencias, numeros, { desde: 16 }).map(({ desde, hasta, numero }) => [desde, hasta, numero]), [[4, 14, 2]])
    assert.deepEqual(marcasDeEvidencias(evidencias, numeros, { hasta: 10 }).map(({ desde, hasta }) => [desde, hasta]), [[0, 10]])
  })

  test('sin marcas devuelve el texto entero', () => {
    assert.deepEqual(partirConMarcas('hola', []), [{ texto: 'hola' }])
    assert.deepEqual(partirConMarcas('', []), [])
  })
})
