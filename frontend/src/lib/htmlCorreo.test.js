import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { decodificarEntidades, direccionCompleta, leerHtml, trozos } from './htmlCorreo.js'

describe('leerHtml', () => {
  test('saca el texto que se ve, con sus saltos', () => {
    const { texto } = leerHtml('<table><tr><td>Hola&nbsp;Ana</td><td>chau</td></tr></table><p>Uno<br>dos</p><p>tres</p>')
    assert.equal(texto, 'Hola Ana chau\n\nUno\ndos\n\ntres')
  })

  test('cada enlace sabe qué texto muestra y en qué lugar está', () => {
    const leido = leerHtml('<p>Entrá a <a href="https://robo.example.net/a?x=1&amp;y=2">www.banco.com.ar</a> ya</p>')
    const [enlace] = leido.enlaces
    assert.equal(enlace.href, 'https://robo.example.net/a?x=1&y=2')
    assert.equal(enlace.texto, 'www.banco.com.ar')
    assert.equal(leido.texto.slice(enlace.desde, enlace.hasta), 'www.banco.com.ar')
  })

  test('lo escondido va aparte, venga en el estilo de la etiqueta o en una clase', () => {
    const leido = leerHtml('<style>.x{display:none} @media (max-width:600px){.movil{display:none}}</style><div class="x">secreto</div><span style="font-size:0">otro</span><b class="movil">visible</b>')
    assert.equal(leido.texto.trim(), 'visible')
    assert.equal(leido.oculto, 'secreto otro')
  })

  test('anota formularios, campos y lo que se ejecuta', () => {
    const leido = leerHtml('<meta http-equiv="refresh" content="0;url=https://a.example.net"><form action="https://b.example.net" method="POST"><input type="password" name="clave"><input type="hidden" name="z"></form><img src="x" onerror="a()"><script>b()</script><script type="application/ld+json">{}</script>')
    assert.deepEqual(leido.formularios, [{ accion: 'https://b.example.net', metodo: 'post' }])
    assert.deepEqual(leido.campos.map((campo) => campo.tipo), ['password'])
    assert.equal(leido.refresco, 'https://a.example.net')
    assert.equal(leido.scripts, 2)
  })

  test('completa las direcciones que no dicen el sitio', () => {
    const sinBase = leerHtml('<a href="//robo.example.net/a">x</a><a href="www.example.com/b">y</a><a href="#abajo">z</a><a href="mailto:ana@example.com">w</a>')
    assert.deepEqual(sinBase.enlaces.map((enlace) => enlace.href), ['https://robo.example.net/a', 'http://www.example.com/b', '#abajo', 'mailto:ana@example.com'])
    const conBase = leerHtml('<base href="http://robo.example.net/x/"><a href="login">x</a><form action="/datos"></form><iframe src="marco.html"></iframe><meta http-equiv="refresh" content="0;url=ya">')
    assert.equal(conBase.enlaces[0].href, 'http://robo.example.net/x/login')
    assert.equal(conBase.formularios[0].accion, 'http://robo.example.net/datos')
    assert.deepEqual(conBase.marcos, ['http://robo.example.net/x/marco.html'])
    assert.equal(conBase.refresco, 'http://robo.example.net/x/ya')
  })

  test('dice si no llegó a leerlo entero, sin contar las fotos que trae adentro', () => {
    assert.equal(leerHtml('hola', { maximo: 4 }).cortado, false)
    assert.equal(leerHtml('hola!', { maximo: 4 }).cortado, true)
    const foto = `<img src="data:image/png;base64,${'A'.repeat(5000)}">`
    const leido = leerHtml(`${foto}${foto}<a href="https://example.com/a">ver</a>`, { maximo: 300 })
    assert.equal(leido.cortado, false)
    assert.equal(leido.enlaces[0].href, 'https://example.com/a')
  })

  test('un HTML roto no hace fallar', () => {
    for (const html of ['<a href="x', '<<<>>>', '</p></p>', '<style>', '<script>', '<!-- sin cerrar', '<a href=https://a.example.net>x', null]) assert.doesNotThrow(() => leerHtml(html))
    assert.equal(leerHtml('<a href=https://a.example.net/b>x').enlaces[0].href, 'https://a.example.net/b')
  })
})

test('trozos no confunde un signo menor con una etiqueta', () => {
  assert.deepEqual(trozos('3 < 5').map((trozo) => trozo.texto).join(''), '3 < 5')
})

test('direccionCompleta', () => {
  const casos = [
    ['https://example.com/a', null, 'https://example.com/a'],
    ['  https://example.com/a  ', null, 'https://example.com/a'],
    ['//example.com/a', null, 'https://example.com/a'],
    ['\\\\example.com\\a', null, 'https://example.com/a'],
    ['https:\\\\example.com\\a', null, 'https://example.com/a'],
    ['www.example.com', null, 'http://www.example.com/'],
    ['pagar', 'https://example.com/x/', 'https://example.com/x/pagar'],
    ['../pagar', 'https://example.com/x/y/', 'https://example.com/x/pagar'],
    ['pagar', null, 'pagar'],
    ['#abajo', null, '#abajo'],
    ['tel:+5491155551234', 'https://example.com/', 'tel:+5491155551234'],
    ['', 'https://example.com/', ''],
    [null, null, ''],
  ]
  for (const [direccion, base, esperada] of casos) assert.equal(direccionCompleta(direccion, base), esperada, `${direccion}`)
})

test('decodificarEntidades', () => {
  assert.equal(decodificarEntidades('&lt;b&gt; &aacute; &#241; &#xF1; &euro; &copy; &nada; &amp;amp;'), '<b> á ñ ñ € © &nada; &amp;')
})
