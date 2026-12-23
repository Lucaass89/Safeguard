import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { armarRegistro, combinarFichas, conEvento, pasoInicial } from './registroSimulacion.js'

describe('registro de la simulación', () => {
  test('una clave inventada no sale en la llamada', () => {
    const clave = 'clave-inventada-NoSalir-4821'
    const llamada = armarRegistro('token-de-prueba', 'datos', clave)
    const texto = JSON.stringify(llamada)
    assert.equal(texto.includes(clave), false)
    assert.equal(texto.includes('escrito'), false)
    assert.deepEqual(llamada, { p_token: 'token-de-prueba', p_evento: 'datos' })
  })

  test('nombre, correo y clave de la tienda tampoco salen', () => {
    const escrito = 'Ana Pérez\nana@ejemplo.com\nclave-inventada-NoSalir-4821'
    const llamada = armarRegistro('token-de-prueba', 'clic', escrito)
    assert.equal(JSON.stringify(llamada).includes('clave-inventada-NoSalir-4821'), false)
    assert.equal(JSON.stringify(llamada).includes('ana@ejemplo.com'), false)
    assert.deepEqual(Object.keys(llamada).sort(), ['p_evento', 'p_token'])
  })
})

const FICHA = { nombre: 'Ana', hizo_clic: false, ingreso_datos: false, capacitado: false, reconocio: false, categoria: 'BANCO' }

describe('qué ve cada persona al abrir su enlace', () => {
  test('la primera vez ve la página trampa', () => {
    assert.equal(pasoInicial(FICHA), 'pagina')
  })

  test('si ya había tocado el enlace, vuelve directo a la explicación', () => {
    assert.equal(pasoInicial({ ...FICHA, hizo_clic: true }), 'leccion')
    assert.equal(pasoInicial({ ...FICHA, hizo_clic: true, ingreso_datos: true }), 'leccion')
    assert.equal(pasoInicial({ ...FICHA, hizo_clic: true, capacitado: true }), 'leccion')
    assert.equal(pasoInicial({ ...FICHA, hizo_clic: true, reconocio: true }), 'leccion')
  })

  test('si ya le contaron que lo hizo bien, no vuelve a caer en la trampa', () => {
    assert.equal(pasoInicial({ ...FICHA, reconocio: true }), 'reconocimiento')
  })
})

describe('el estado de la persona en la página', () => {
  test('cada evento deja lo mismo que guarda la base', () => {
    assert.deepEqual(conEvento(FICHA, 'abrio'), FICHA)
    assert.equal(conEvento(FICHA, 'clic').hizo_clic, true)
    assert.equal(conEvento(FICHA, 'clic').ingreso_datos, false)
    const datos = conEvento(FICHA, 'datos')
    assert.equal(datos.hizo_clic && datos.ingreso_datos, true)
    assert.equal(conEvento(FICHA, 'capacitacion').capacitado, true)
    assert.equal(conEvento(FICHA, 'reconocimiento').reconocio, true)
    assert.equal(FICHA.hizo_clic, false)
    assert.equal(conEvento(null, 'clic'), null)
  })

  test('una respuesta que llega tarde no borra lo que ya pasó', () => {
    const conDatos = conEvento(FICHA, 'datos')
    const vieja = { ...FICHA, hizo_clic: true, ingreso_datos: false }
    const juntas = combinarFichas(conDatos, vieja)
    assert.equal(juntas.ingreso_datos, true)
    assert.equal(juntas.hizo_clic, true)
    assert.equal(juntas.capacitado, false)
    assert.equal(combinarFichas(null, FICHA), FICHA)
    assert.equal(combinarFichas(FICHA, null), FICHA)
  })
})
