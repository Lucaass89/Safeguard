import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { esCbu, paisDePrefijo, telefonosDeAfuera, telefonosEn, traeCbu } from './telefonos.js'

const textos = (texto) => telefonosEn(texto).map((telefono) => telefono.texto)

describe('teléfonos en un texto', () => {
  test('encuentra los de Argentina con y sin prefijo', () => {
    assert.equal(textos('llamame al 11 2345-6789').length, 1)
    assert.equal(textos('llamame al +54 9 11 2345-6789').length, 1)
    assert.equal(textos('0800-333-1234').length, 1)
  })

  test('un monto, un DNI o un número de pedido no son teléfonos', () => {
    for (const texto of ['son $1.250.000', 'DNI: 30123456', 'pedido 45678901', 'el 15/10/2026 a las 18:30']) {
      assert.deepEqual(textos(texto), [], texto)
    }
  })

  test('dice de qué país es el prefijo', () => {
    assert.equal(paisDePrefijo('447911123456'), 'Reino Unido')
    assert.equal(paisDePrefijo('5491123456789'), 'Argentina')
    assert.equal(paisDePrefijo('2348031234567'), 'Nigeria')
  })

  test('solo cuenta como de afuera el que trae otro prefijo', () => {
    assert.deepEqual(telefonosDeAfuera('soy del +54 9 11 2345-6789'), [])
    assert.equal(telefonosDeAfuera('escribime al +44 7911 123456')[0].pais, 'Reino Unido')
    assert.equal(telefonosDeAfuera('marcá 00 44 7911 123456')[0].pais, 'Reino Unido')
  })

  test('lee el número que trae un enlace de WhatsApp', () => {
    const [telefono] = telefonosDeAfuera('hablame por https://wa.me/447911123456')
    assert.equal(telefono.texto, '+447911123456')
    assert.equal(telefono.enlace, true)
  })
})

test('un CBU tiene 22 dígitos, con o sin espacios', () => {
  assert.equal(esCbu('0000003100012345678901'), true)
  assert.equal(esCbu('0000 0031 0001 2345 6789 01'), true)
  assert.equal(esCbu('123456'), false)
  assert.equal(traeCbu('transferí al 0000 0031 0001 2345 6789 01'), true)
  assert.equal(traeCbu('mi teléfono es 11 2345-6789'), false)
})
