import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { POCO_TEXTO, queHacer } from './analisis.js'
import { analizarWhatsapp } from './analisisWhatsapp.js'
import { consejoDe, fraseSegunPedido, ORDEN_PEDIDOS, pedidoPrincipal } from './consejos.js'
import { NOMBRE_PEDIDO } from './engano.js'
import { casoGuardado, motivosCortos, porQueSinVerificar } from './veredicto.js'

const NIVELES = ['rojo', 'amarillo', 'gris', 'verde']

describe('consejos según lo que te piden', () => {
  test('un enlace sigue con el consejo de siempre', () => {
    for (const nivel of NIVELES) assert.equal(consejoDe({ nivel }), queHacer(nivel))
  })

  test('si la página te hace pegar una orden, el consejo es no pegarla', () => {
    const senales = [{ id: 'pega_una_orden', puntos: 70 }]
    assert.match(consejoDe({ nivel: 'rojo', senales }), /^No pegues nada/)
    assert.equal(consejoDe({ nivel: 'rojo', senales: [] }), queHacer('rojo'))
    assert.equal(consejoDe(null), queHacer(undefined))
  })

  test('cada contenido tiene un consejo propio para cada color', () => {
    for (const contenido of ['mensaje', 'correo', 'pdf', 'archivo']) {
      const textos = NIVELES.map((nivel) => consejoDe({ contenido, nivel }))
      assert.equal(new Set(textos).size, NIVELES.length, contenido)
      for (const texto of textos) assert.ok(texto.length > 40 && texto.endsWith('.'), contenido)
    }
  })

  test('todo lo que el motor puede marcar como pedido tiene su consejo y su frase', () => {
    assert.deepEqual([...ORDEN_PEDIDOS].sort(), Object.keys(NOMBRE_PEDIDO).sort())
    for (const pedido of ORDEN_PEDIDOS) {
      const caso = { contenido: 'mensaje', nivel: 'rojo', pide: [pedido] }
      assert.notEqual(consejoDe(caso), consejoDe({ ...caso, pide: [] }), pedido)
      assert.notEqual(fraseSegunPedido(caso, 'peligroso'), 'No contestes', pedido)
    }
  })

  test('si piden varias cosas, primero va la más grave', () => {
    assert.equal(pedidoPrincipal({ pide: ['datos', 'plata', 'codigo'] }), 'codigo')
    assert.equal(pedidoPrincipal({ pide: ['plata', 'control'] }), 'control')
    assert.equal(pedidoPrincipal({}), null)
  })

  test('el cuento del familiar dice que no mandes plata y que llames', () => {
    const caso = analizarWhatsapp('Hola ma, cambié de número. Necesito que me transfieras $85.000 urgente, después te explico')
    assert.equal(caso.nivel, 'rojo')
    assert.equal(fraseSegunPedido(caso, 'peligroso'), 'No mandes plata')
    assert.match(consejoDe(caso), /número de siempre/)
  })

  test('una deuda trucha dice que no pagues desde ahí, no que llames a un conocido', () => {
    const caso = analizarWhatsapp('Edesur: su factura está vencida y le vamos a cortar el servicio hoy. Pague acá: http://edesur-pagos.xyz/deuda')
    assert.equal(caso.nivel, 'rojo')
    assert.ok(caso.pide.includes('plata'))
    assert.equal(fraseSegunPedido(caso, 'peligroso'), 'No pagues desde ahí')
    assert.match(consejoDe(caso), /entrando vos a la app o al sitio oficial/)
  })

  test('un QR tiene su propio consejo y puede traer uno más preciso', () => {
    const textos = NIVELES.map((nivel) => consejoDe({ contenido: 'qr', nivel }))
    assert.equal(new Set(textos).size, NIVELES.length)
    assert.equal(consejoDe({ contenido: 'qr', nivel: 'rojo', consejo: 'No lo escanees.' }), 'No lo escanees.')
    assert.equal(fraseSegunPedido({ contenido: 'qr', nivel: 'rojo' }, 'peligroso'), 'No lo uses')
  })

  test('un archivo no cambia el consejo por lo que diga su texto', () => {
    const base = { contenido: 'archivo', nivel: 'rojo' }
    assert.equal(consejoDe({ ...base, pide: ['plata'] }), consejoDe(base))
    assert.equal(fraseSegunPedido({ ...base, pide: ['plata'] }, 'peligroso'), 'No lo abras')
  })

  test('si el texto es muy corto pide el mensaje entero, también desde el historial', () => {
    const caso = analizarWhatsapp('noesunaurl')
    const guardado = casoGuardado({ entrada: 'whatsapp', url_analizada: caso.url, dominio: caso.dominio, nivel_riesgo: 'gris', explicacion: caso.motivos.join(' '), puntuacion_riesgo: 0 })
    for (const uno of [caso, guardado]) {
      assert.match(consejoDe(uno), /^Pegá el mensaje entero/)
      assert.equal(fraseSegunPedido(uno, 'sin_verificar'), 'Pegá el mensaje entero')
      assert.equal(porQueSinVerificar(uno), POCO_TEXTO)
    }
    assert.deepEqual(motivosCortos(caso.motivos, { conCausa: true }).lista, [])
  })

  test('un enlace no tiene frase propia: usa la del color', () => {
    assert.equal(fraseSegunPedido({ nivel: 'rojo' }, 'peligroso'), null)
  })
})
