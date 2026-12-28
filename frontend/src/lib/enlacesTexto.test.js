import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { destapar, enlacesDelTexto, enlacesEn, tramosDeCorreo, tramosDeEnlace } from './enlacesTexto.js'

describe('enlaces en un texto', () => {
  test('encuentra direcciones con y sin https', () => {
    assert.deepEqual(enlacesDelTexto('Entrá a https://a.com/x y a banco-ar.top/pagar'), ['https://a.com/x', 'banco-ar.top/pagar'])
  })

  test('no arrastra la puntuación del final', () => {
    assert.deepEqual(enlacesDelTexto('(mirá https://a.com/x).'), ['https://a.com/x'])
    assert.deepEqual(enlacesDelTexto('https://es.wikipedia.org/wiki/Faro_(luz)'), ['https://es.wikipedia.org/wiki/Faro_(luz)'])
  })

  test('dos palabras pegadas por un punto no son un enlace', () => {
    for (const texto of ['Hola.Me llamo Ana', 'nos vemos.no te olvides', 'llegué bien.es tarde', 'ver informe.md', 'comprimido.zip']) {
      assert.deepEqual(enlacesDelTexto(texto), [], texto)
    }
  })

  test('un alias para transferir no es un sitio', () => {
    assert.deepEqual(enlacesDelTexto('mi alias es perro.gato.casa'), [])
    assert.deepEqual(enlacesDelTexto('transferí a juan.perez.mp'), [])
  })

  test('el nombre de un servicio de alojamiento, sin nada más, no es un enlace', () => {
    assert.deepEqual(enlacesDelTexto('Lo publicamos en github.io y en netlify.app'), [])
    assert.deepEqual(enlacesDelTexto('Está en s3.amazonaws.com/cosas/a.html'), ['s3.amazonaws.com/cosas/a.html'])
    assert.deepEqual(enlacesDelTexto('Está en alguien.github.io'), ['alguien.github.io'])
  })

  test('con muchos enlaces y correos mezclados no se pisan', () => {
    const texto = 'ana@banco.com.ar https://a.com/x b.com.ar/y beto@otro.com.ar c.com.ar/z'
    assert.deepEqual(tramosDeEnlace(texto).map((tramo) => tramo.texto), ['https://a.com/x', 'b.com.ar/y', 'c.com.ar/z'])
  })

  test('una dirección de correo no cuenta como enlace', () => {
    assert.deepEqual(enlacesDelTexto('escribime a ana@banco.com.ar'), [])
    assert.deepEqual(tramosDeCorreo('escribime a ana@banco.com.ar.').map((tramo) => tramo.texto), ['ana@banco.com.ar'])
  })

  test('lee los enlaces escritos camuflados', () => {
    assert.deepEqual(enlacesDelTexto('entrá a banco-seguro punto com'), ['banco-seguro.com'])
    assert.deepEqual(enlacesDelTexto('hxxps://banco[.]top/ya'), ['https://banco.top/ya'])
    assert.equal(destapar('banco(punto)com'), 'banco.com')
  })

  test('cada tramo dice dónde está en el texto', () => {
    const texto = 'Pagá en pagos.top/ya hoy'
    const [tramo] = tramosDeEnlace(texto)
    assert.equal(texto.slice(tramo.desde, tramo.hasta), 'pagos.top/ya')
  })

  test('enlacesEn deja solo lo que el detector puede revisar', () => {
    assert.deepEqual(enlacesEn('  Mirá www.google.com  '), ['www.google.com'])
    assert.deepEqual(enlacesEn(null), [])
  })
})
