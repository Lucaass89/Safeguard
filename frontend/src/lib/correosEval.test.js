import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { evaluarCorreos, fuenteDe, leerCorreos } from '../../eval/correos.js'
import { leerCorreo } from './correoMime.js'
import { NOMBRE_PEDIDO } from './engano.js'

describe('correos de la evaluación', () => {
  const casos = leerCorreos()

  test('cada uno tiene nombre propio, remitente y dice qué se espera', () => {
    assert.ok(casos.length >= 60)
    assert.equal(new Set(casos.map((caso) => caso.id)).size, casos.length)
    for (const caso of casos) {
      assert.equal(typeof caso.engano, 'boolean', caso.id)
      for (const pedido of caso.pide ?? []) assert.ok(pedido in NOMBRE_PEDIDO, caso.id)
      assert.ok(leerCorreo(fuenteDe(caso)).de.length > 0 || caso.pegado, caso.id)
    }
  })
})

test('evaluarCorreos cuenta aciertos, falsas alarmas y pedidos', () => {
  const { tasas, matriz } = evaluarCorreos([
    { id: 'a', engano: true, de: 'Banco Galicia <x@robo.example.net>', asunto: 'Aviso', html: '<p>Respondé este correo con tu clave de homebanking</p>', pide: ['clave'] },
    { id: 'b', engano: false, de: 'Ana <ana@example.com>', asunto: 'Asado', html: '<p>¿Venís el sábado?</p>' },
  ])
  assert.deepEqual(tasas, { deteccion: 1, enRojo: 1, falsasAlarmas: 0, pedidos: 1 })
  assert.equal(matriz.legitimo.verde, 1)
})
