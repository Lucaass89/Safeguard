import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { POCO_TEXTO, queHacer } from './analisis.js'
import { analizarWhatsapp } from './analisisWhatsapp.js'
import { consejoDe, fraseSegunPedido, ORDEN_PEDIDOS, pedidoPrincipal } from './consejos.js'
import { NOMBRE_PEDIDO } from './engano.js'
import { prepararArchivo } from './lecturaLocal.js'
import { cerrarPlan } from './variosEnlaces.js'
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

  test('prestar tu cuenta tiene su propio consejo', () => {
    const caso = analizarWhatsapp('Necesito tu cuenta para recibir una transferencia, te doy el 10%')
    assert.equal(fraseSegunPedido(caso, 'peligroso'), 'No prestes tu cuenta')
    assert.match(consejoDe(caso), /^No prestes tu cuenta/)
    assert.match(consejoDe({ ...caso, nivel: 'amarillo' }), /si no conocés bien a quien lo pide/)
  })

  test('una compra o una seña dice que no pagues por adelantado', () => {
    const caso = analizarWhatsapp('Te lo despacho por correo apenas me acredite la transferencia')
    assert.equal(caso.nivel, 'amarillo')
    assert.equal(fraseSegunPedido(caso, 'sospechoso'), 'Miralo antes de pagar')
    assert.match(consejoDe(caso), /^No pagues antes de ver/)
    const otra = { ...caso, senales: [...caso.senales, { id: 'msj_pide_plata', puntos: 22 }] }
    assert.equal(fraseSegunPedido(otra, 'sospechoso'), 'Llamá antes de mandar plata')
  })

  test('si van a pasar por tu casa a buscar plata, el consejo es no abrir', () => {
    const caso = { ...analizarWhatsapp('Señora, mañana pasamos por su casa a canjear los billetes viejos por los nuevos'), nivel: 'rojo' }
    assert.equal(fraseSegunPedido(caso, 'peligroso'), 'No entregues plata')
    assert.match(consejoDe(caso), /^No le abras a nadie/)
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

  test('si algo no se pudo mirar, dice qué hacer con eso', () => {
    const gris = (contenido, id, extras = {}) => ({ contenido, nivel: 'gris', senales: [{ id, puntos: 0 }], enlaces: [], ...extras })
    const casos = {
      cor_adjunto_cerrado: ['correo', 'No abras el adjunto todavía', /^No abras el adjunto/],
      arc_vacio: ['archivo', 'Bajalo de nuevo', /^Bajalo otra vez/],
      arc_foto_cerrada: ['archivo', 'No escanees el código todavía', /código QR/],
      pdf_sin_lector: ['pdf', 'Probá revisarlo de nuevo', /recargá la página/],
      cor_muy_largo: ['correo', 'No toques los enlaces todavía', /^Copiá solo el enlace/],
      demasiados_enlaces: ['mensaje', 'No toques los enlaces todavía', /^Copiá solo el enlace/],
    }
    for (const [id, [contenido, frase, consejo]] of Object.entries(casos)) {
      const caso = gris(contenido, id)
      assert.equal(fraseSegunPedido(caso, 'sin_verificar'), frase, id)
      assert.match(consejoDe(caso), consejo, id)
      assert.equal(consejoDe({ ...caso, nivel: 'rojo' }), consejoDe({ contenido, nivel: 'rojo' }), id)
      assert.equal(consejoDe({ ...caso, enlaces: [{ sinVerificar: true }] }), consejoDe({ contenido, nivel: 'gris' }), id)
    }
  })

  test('si el archivo se miró entero y lo que falta es un enlace, el consejo habla del enlace y no del archivo', async () => {
    const contacto = ['BEGIN:VCARD', 'VERSION:3.0', 'FN:Marta Pérez', 'URL:https://www.martaperez.es', 'END:VCARD'].join('\r\n')
    const plan = await prepararArchivo(new File([contacto], 'marta.vcf'), { leerImagen: async () => [] })
    const caso = await cerrarPlan(plan, { abrir: async () => null, consultar: async () => ({ amenazas: new Map(), fallo: null }) })
    assert.equal(caso.nivel, 'gris')
    assert.equal(caso.faltaMirar, false)
    assert.match(consejoDe(caso), /^Miramos el archivo, pero no pudimos verificar un enlace/)
    assert.equal(fraseSegunPedido(caso, 'sin_verificar'), 'No toques el enlace todavía')
    assert.equal(consejoDe({ ...caso, faltaMirar: true }), consejoDe({ contenido: 'archivo', nivel: 'gris' }))
    assert.match(consejoDe({ contenido: 'pdf', nivel: 'gris', faltaMirar: false, enlaces: [{ sinVerificar: true }] }), /verificar un enlace/)
    for (const contenido of ['mensaje', 'correo']) assert.equal(consejoDe({ contenido, nivel: 'gris', faltaMirar: false, enlaces: [{ sinVerificar: true }] }), consejoDe({ contenido, nivel: 'gris' }))
  })

  test('de una imagen con un código raro dice que no lo escanees, no que la borres', () => {
    const foto = (nivel, extras = {}) => ({ contenido: 'archivo', nivel, archivo: { clase: 'imagen' }, enlaces: [{ dominio: 'example.com' }], senales: [], ...extras })
    for (const nivel of ['rojo', 'amarillo', 'gris']) {
      assert.match(consejoDe(foto(nivel)), /escanees/, nivel)
      assert.match(fraseSegunPedido(foto(nivel), 'peligroso'), /código/, nivel)
    }
    assert.match(consejoDe(foto('rojo', { enlaces: [], senales: [{ id: 'arc_qr_acceso' }] })), /^No escanees/)
    assert.equal(consejoDe(foto('verde')), consejoDe({ contenido: 'archivo', nivel: 'verde' }))
    assert.equal(consejoDe(foto('rojo', { archivo: { clase: 'programa' } })), consejoDe({ contenido: 'archivo', nivel: 'rojo' }))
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
