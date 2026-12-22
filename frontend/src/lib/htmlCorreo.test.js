import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { decodificarEntidades, leerHtml, trozos } from './htmlCorreo.js'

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

  test('un HTML roto no hace fallar', () => {
    for (const html of ['<a href="x', '<<<>>>', '</p></p>', '<style>', '<script>', '<!-- sin cerrar', '<a href=https://a.example.net>x', null]) assert.doesNotThrow(() => leerHtml(html))
    assert.equal(leerHtml('<a href=https://a.example.net/b>x').enlaces[0].href, 'https://a.example.net/b')
  })
})

test('trozos no confunde un signo menor con una etiqueta', () => {
  assert.deepEqual(trozos('3 < 5').map((trozo) => trozo.texto).join(''), '3 < 5')
})

test('decodificarEntidades', () => {
  assert.equal(decodificarEntidades('&lt;b&gt; &aacute; &#241; &#xF1; &euro; &copy; &nada; &amp;amp;'), '<b> á ñ ñ € © &nada; &amp;')
})
