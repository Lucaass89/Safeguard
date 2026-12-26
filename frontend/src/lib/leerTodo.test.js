import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { completarEventos, enPartes, leerTodo } from './leerTodo.js'

function tablaDe(cantidad, { fallaEn = null } = {}) {
  const pedidos = []
  const pedir = async (desde, hasta) => {
    pedidos.push([desde, hasta])
    if (pedidos.length === fallaEn) return { data: null, error: { message: 'sin red' } }
    const filas = Array.from({ length: cantidad }, (_, indice) => indice)
    return { data: filas.slice(desde, hasta + 1), error: null }
  }
  return { pedir, pedidos }
}

describe('leerTodo', () => {
  test('una lista corta se lee en un solo pedido', async () => {
    const { pedir, pedidos } = tablaDe(40)
    assert.equal((await leerTodo(pedir)).data.length, 40)
    assert.deepEqual(pedidos, [[0, 999]])
  })

  test('un equipo de más de mil personas se lee entero', async () => {
    const { pedir, pedidos } = tablaDe(2300)
    const { data, error } = await leerTodo(pedir)
    assert.equal(error, null)
    assert.equal(data.length, 2300)
    assert.deepEqual(data, Array.from({ length: 2300 }, (_, indice) => indice))
    assert.deepEqual(pedidos, [
      [0, 999],
      [1000, 1999],
      [2000, 2999],
    ])
  })

  test('si justo se llena la última página, pregunta una vez más y termina', async () => {
    const { pedir, pedidos } = tablaDe(2000)
    assert.equal((await leerTodo(pedir)).data.length, 2000)
    assert.equal(pedidos.length, 3)
  })

  test('si una página falla no devuelve una lista a medias', async () => {
    const { pedir } = tablaDe(2300, { fallaEn: 2 })
    const { data, error } = await leerTodo(pedir)
    assert.equal(data, null)
    assert.equal(error.message, 'sin red')
  })

  test('tiene un tope para no quedar pidiendo', async () => {
    const { pedir, pedidos } = tablaDe(500)
    await leerTodo(pedir, { porPagina: 10, maximo: 30 })
    assert.equal(pedidos.length, 3)
  })
})

test('enPartes separa una lista larga', () => {
  assert.deepEqual(enPartes([1, 2, 3, 4, 5], 2), [[1, 2], [3, 4], [5]])
  assert.deepEqual(enPartes([], 2), [])
})

describe('completarEventos', () => {
  const personas = (cantidad) => Array.from({ length: cantidad }, (_, indice) => ({ id: indice }))

  test('las campañas chicas quedan como vinieron, sin pedir nada más', async () => {
    const pedidos = []
    const campanas = [{ id: 'a', eventos_simulacion: personas(40) }, { id: 'b' }]
    const leidas = await completarEventos(campanas, (id) => pedidos.push(id))
    assert.equal(leidas.campanas, campanas)
    assert.equal(leidas.error, null)
    assert.deepEqual(pedidos, [])
  })

  test('una campaña de más de mil personas se completa', async () => {
    const pedir = async (id, desde, hasta) => ({ data: personas(1700).slice(desde, hasta + 1), error: null })
    const { campanas } = await completarEventos(
      [{ id: 'grande', nombre: 'Marzo', eventos_simulacion: personas(1000) }, { id: 'chica', eventos_simulacion: personas(3) }],
      pedir,
    )
    assert.equal(campanas[0].eventos_simulacion.length, 1700)
    assert.equal(campanas[0].nombre, 'Marzo')
    assert.equal(campanas[1].eventos_simulacion.length, 3)
  })

  test('si no se puede completar lo avisa, para no mostrar un porcentaje a medias', async () => {
    const leidas = await completarEventos([{ id: 'grande', eventos_simulacion: personas(1000) }], async () => ({
      data: null,
      error: { message: 'sin red' },
    }))
    assert.equal(leidas.error.message, 'sin red')
  })

  test('sin campañas devuelve una lista vacía', async () => {
    assert.deepEqual(await completarEventos(null, () => {}), { campanas: [], error: null })
  })
})
