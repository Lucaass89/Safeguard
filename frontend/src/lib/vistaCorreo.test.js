import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { armarCorreo } from '../../eval/armarArchivos.js'
import { analizarCorreo } from './analisisCorreo.js'
import { leerHtml } from './htmlCorreo.js'
import { numerosDe } from './marcasVista.js'
import { armarVistaCorreo, dibujarHtml, documentoSeguro, escapar, estiloSeguro, remitenteParaVer } from './vistaCorreo.js'

const dibujar = (html, opciones) => dibujarHtml(leerHtml(html), opciones)

describe('la vista del correo no deja pasar nada peligroso', () => {
  test('ni código, ni formularios, ni marcos', () => {
    const dibujado = dibujar('<script>a()</script><img src=x onerror="a()"><form action="https://x.example.net"><input type="password" name="clave" onfocus="a()"></form><iframe src="https://x.example.net"></iframe><object data="x"></object><b onclick="a()">hola</b><svg onload="a()"></svg><a href="javascript:a()">tocar</a>')
    assert.doesNotMatch(dibujado, /<script|onerror|onclick|onfocus|onload|<form|<input|<iframe|<object|<svg|javascript:|href=/i)
    assert.match(dibujado, /<b>hola<\/b>/)
  })

  test('no baja nada de afuera', () => {
    const dibujado = dibujar('<img src="https://espia.example.net/p.png" alt="Logo" width="200"><img src="https://espia.example.net/x.gif" width="1" height="1"><div style="background:url(https://espia.example.net/f.png)">x</div><style>@import url(https://espia.example.net/a.css); .a{background-image:url("https://espia.example.net/b.png")}</style><link rel="stylesheet" href="https://espia.example.net/c.css">')
    assert.doesNotMatch(dibujado, /espia\.example\.net/)
    assert.match(dibujado, /sgv-foto[^>]*>Logo</)
  })

  test('la política del documento cierra todo lo demás', () => {
    const documento = documentoSeguro('<p>hola</p>')
    assert.match(documento, /default-src 'none'; img-src data:; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'/)
    assert.match(documento, /no-referrer/)
  })

  test('las fotos que vienen adentro sí se ven', () => {
    const bytes = Uint8Array.of(1, 2, 3)
    assert.match(dibujar('<img src="cid:logo1">', { imagenes: [{ cid: 'logo1', tipo: 'image/png', bytes }] }), /src="data:image\/png;base64,AQID"/)
    assert.doesNotMatch(dibujar('<img src="cid:logo1">', { imagenes: [{ cid: 'logo1', tipo: 'image/svg+xml', bytes }] }), /<img/)
    assert.doesNotMatch(dibujar('<img src="data:text/html;base64,AAAA">'), /<img/)
  })

  test('estiloSeguro saca lo que puede salir del cuadro', () => {
    assert.equal(estiloSeguro('position: fixed; color: red'), 'position:static; color: red')
    assert.doesNotMatch(estiloSeguro('width: expression(a()); behavior: url(x.htc); background: u\\rl(https://x.example.net)'), /expression|behavior|https/)
    assert.doesNotMatch(estiloSeguro('a{} </style><script>x</script>'), /<\/style|<script/)
  })

  test('escapar', () => {
    assert.equal(escapar('<a href="x">\'&'), '&lt;a href=&quot;x&quot;&gt;&#39;&amp;')
    assert.equal(escapar(null), '')
  })
})

describe('armarVistaCorreo', () => {
  const revisar = (datos) => {
    const resultado = analizarCorreo(armarCorreo({ de: 'Banco Galicia <x@robo.example.net>', asunto: 'Tu cuenta fue bloqueada', ...datos }))
    return { resultado, vista: armarVistaCorreo(resultado, numerosDe(resultado.motivos)) }
  }

  test('dice a dónde va de verdad cada enlace', () => {
    const { vista } = revisar({ html: '<p>Entrá a <a href="https://robo.example.net/x">https://www.galicia.ar</a></p>' })
    assert.match(vista.documento, /sgv-destino sgv-rojo">va a robo\.example\.net</)
    assert.match(vista.documento, /<mark class="sgv-marca" data-numero="\d+">https:\/\/www\.galicia\.ar<\/mark>/)
  })

  test('si un sitio aparece dos veces, lo marca con el peor de los dos', () => {
    const { vista } = revisar({ html: '<p>Hola</p><a href="https://raro.xyz/login/verificar/cuenta?clave=1">Primero</a> <a href="https://www.raro.xyz/">Después</a>' })
    const alReves = revisar({ html: '<p>Hola</p><a href="https://www.raro.xyz/">Primero</a> <a href="https://raro.xyz/login/verificar/cuenta?clave=1">Después</a>' }).vista
    const colores = (una) => [...una.documento.matchAll(/sgv-destino sgv-(\w+)/g)].map(([, color]) => color)
    assert.deepEqual(colores(vista), colores(alReves))
    assert.ok(colores(vista).length)
  })

  test('numera el pedido de la clave con el mismo número del motivo', () => {
    const { resultado, vista } = revisar({ html: '<p>Hola</p><p>Respondé este correo con tu clave de homebanking.</p>' })
    const motivo = resultado.evidencias.find((evidencia) => evidencia.id === 'msj_pide_clave').texto
    assert.match(vista.documento, new RegExp(`data-numero="${numerosDe(resultado.motivos).get(motivo)}"`))
  })

  test('un correo de solo texto también se ve', () => {
    const { vista } = revisar({ texto: 'Hola <b>Ana</b>\nchau' })
    assert.match(vista.documento, /<pre class="sgv-texto">Hola &lt;b&gt;Ana&lt;\/b&gt;\s+chau/)
  })

  test('avisa si había imágenes de afuera que no se bajaron', () => {
    assert.equal(revisar({ html: '<p>Hola</p><img src="https://a.example.net/x.png" width="300">' }).vista.fotosAfuera, true)
    assert.equal(revisar({ html: '<p>Hola</p>' }).vista.fotosAfuera, false)
  })

  test('sin correo no hay vista', () => assert.equal(armarVistaCorreo({}), null))
})

describe('remitenteParaVer', () => {
  test('separa el nombre, el usuario y el dominio, y pone el número del motivo', () => {
    const resultado = analizarCorreo(armarCorreo({ de: 'Banco Galicia <avisos@clientes-aurora.xyz>', asunto: 'Tu cuenta', html: '<p>Hola</p>' }))
    const numeros = numerosDe(resultado.motivos)
    const remitente = remitenteParaVer(resultado, numeros)
    assert.equal(remitente.nombre, 'Banco Galicia')
    assert.equal(remitente.usuario, 'avisos@')
    assert.equal(remitente.dominio, 'clientes-aurora.xyz')
    assert.equal(remitente.verificado, false)
    assert.ok(remitente.numero >= 1)
  })

  test('si la respuesta le llega a otro, lo muestra con el número del motivo', () => {
    const armado = { de: 'Banco Aurora <avisos@bancoaurora.example.net>', asunto: 'Tu cuenta', html: '<p>Hola, contestanos este correo</p>' }
    const conOtro = analizarCorreo(armarCorreo({ ...armado, responder: 'aurora.cobros@gmail.com' }))
    const { respuesta } = remitenteParaVer(conOtro, numerosDe(conOtro.motivos))
    assert.equal(`${respuesta.usuario}${respuesta.dominio}`, 'aurora.cobros@gmail.com')
    assert.match(conOtro.motivos[respuesta.numero - 1], /^Si contestás/)
    const conElMismo = analizarCorreo(armarCorreo({ ...armado, responder: 'ayuda@bancoaurora.example.net' }))
    assert.equal(remitenteParaVer(conElMismo).respuesta, null)
  })

  test('sin nombre muestra la dirección, y sin nada lo dice', () => {
    const soloCorreo = analizarCorreo(armarCorreo({ de: 'ana@example.com', asunto: 'Hola', html: '<p>Hola</p>' }))
    assert.equal(remitenteParaVer(soloCorreo).nombre, 'ana@example.com')
    assert.equal(remitenteParaVer(soloCorreo).numero, null)
    assert.equal(remitenteParaVer({}).nombre, 'Sin remitente')
    assert.equal(remitenteParaVer({ correo: { fecha: 'cualquier cosa' } }).fecha, '')
  })
})
