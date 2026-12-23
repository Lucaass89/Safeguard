import assert from 'node:assert/strict'
import { test } from 'node:test'
import { funciones, partes } from './funciones.js'
import { esPrivada, existeRuta } from './metaPaginas.js'

test('cada página de función lleva a una página que existe y no pide la cuenta', () => {
  for (const [id, funcion] of Object.entries(funciones)) {
    const { ruta } = funcion.accion
    assert.equal(existeRuta(ruta), true, `${id}: ${ruta}`)
    assert.equal(esPrivada(ruta), false, `${id}: ${ruta}`)
    assert.ok(partes[funcion.parte], id)
  }
})

test('las de SafeLink que revisan algo abren la caja y dicen que no hace falta una cuenta', () => {
  for (const id of ['enlace', 'whatsapp', 'pdf', 'correo']) assert.equal(funciones[id].accion.ruta, '/revisar', id)
  const [, respuesta] = funciones.enlace.preguntas.find(([pregunta]) => pregunta === '¿Necesito cuenta?')
  assert.match(respuesta, /^No\./)
})
