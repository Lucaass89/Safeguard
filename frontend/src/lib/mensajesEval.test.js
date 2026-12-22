import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { ESPERADOS, evaluarMensajes, leerMensajes, revisarMensaje } from '../../eval/mensajes.js'
import { NOMBRE_PEDIDO } from './engano.js'

describe('textos de la evaluación', () => {
  const casos = leerMensajes()

  test('cada uno dice qué se espera, por dónde llega y de dónde salió', () => {
    assert.ok(casos.length > 250)
    for (const caso of casos) {
      assert.ok(ESPERADOS.includes(caso.esperado), caso.texto)
      assert.ok(['propio', 'prensa', 'equipo', 'parecido'].includes(caso.fuente), caso.texto)
      assert.ok(caso.texto.trim() && caso.canal, caso.texto)
      if (caso.pide) assert.ok(caso.pide in NOMBRE_PEDIDO, caso.texto)
    }
  })

  test('ninguno está repetido', () => {
    assert.equal(new Set(casos.map((caso) => caso.texto)).size, casos.length)
  })
})

test('evaluarMensajes cuenta aciertos, falsas alarmas y pedidos', () => {
  const resultado = evaluarMensajes([
    { texto: 'Pasame el código de 6 dígitos que te llegó', esperado: 'estafa', pide: 'codigo' },
    { texto: 'Nos vemos a las 8 en casa', esperado: 'legitimo' },
  ])
  assert.deepEqual(resultado.tasas, { deteccion: 1, falsasAlarmas: 0, pedidos: 1 })
  assert.equal(resultado.matriz.estafa.rojo, 1)
})

test('un sitio popular se confirma como lo haría el servidor', () => {
  const texto = 'Recibimos un pedido para restablecer tu contraseña. Si no fuiste vos, ignorá este correo. https://accounts.spotify.com/password-reset'
  assert.equal(revisarMensaje(texto).nivel, 'amarillo')
  assert.equal(revisarMensaje(texto, new Map([['spotify.com', 40]])).nivel, 'verde')
})
