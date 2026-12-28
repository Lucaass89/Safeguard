import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { destinosDeAtributos, destinosDeCampos, destinosDeFormulas, deXml, direccionesDelXml, esWeb, relaciones, sinPrefijos } from './enlacesOffice.js'
import { ENLACES_MAXIMOS } from './ordenes.js'

const relacion = (atributos) => `<Relationships><Relationship ${atributos}/></Relationships>`

test('esWeb mira solo cómo empieza', () => {
  assert.deepEqual(['https://example.com', 'HTTP://example.com', 'mailto:ana@example.com', '#hoja', '', null].map(esWeb), [true, true, false, false, false, false])
})

test('deXml lee el texto aunque venga de dos bytes por letra', () => {
  const ancho = (texto, alReves) => Uint8Array.from([...`\ufeff${texto}`].flatMap((letra) => (alReves ? [letra.charCodeAt(0) >> 8, letra.charCodeAt(0) & 255] : [letra.charCodeAt(0) & 255, letra.charCodeAt(0) >> 8])))
  assert.equal(deXml(new TextEncoder().encode('<a>año</a>')), '<a>año</a>')
  assert.equal(deXml(ancho('<a>año</a>', false)), '<a>año</a>')
  assert.equal(deXml(ancho('<a>año</a>', true)), '<a>año</a>')
  assert.equal(deXml(null), '')
})

test('sinPrefijos deja las etiquetas con su nombre corto y no toca los atributos', () => {
  assert.equal(sinPrefijos('<w:p w:id="1"><ns0:r>a:b</ns0:r></w:p>'), '<p w:id="1"><r>a:b</r></p>')
})

describe('relaciones', () => {
  test('dice qué es, a dónde va y si está afuera, con cualquier comilla y prefijo', () => {
    const esperada = [{ tipo: 'hyperlink', destino: 'https://example.com/a?b=1&c=2', externa: true }]
    assert.deepEqual(relaciones(relacion('Id="r1" Type="http://x/hyperlink" Target="https://example.com/a?b=1&amp;c=2" TargetMode="External"')), esperada)
    assert.deepEqual(relaciones(relacion("TargetMode='External' Target='https://example.com/a?b=1&amp;c=2' Type='http://x/hyperlink'")), esperada)
    assert.deepEqual(relaciones('<rel:Relationships><rel:Relationship Type="http://x/HYPERLINK" Target="https://example.com/a?b=1&amp;c=2" TargetMode="external"></rel:Relationship></rel:Relationships>'), esperada)
  })

  test('las de adentro del archivo no cuentan como externas', () => {
    assert.deepEqual(relaciones(relacion('Type="http://x/image" Target="media/uno.png"')), [{ tipo: 'image', destino: 'media/uno.png', externa: false }])
    assert.deepEqual(relaciones(''), [])
  })
})

describe('destinosDeCampos', () => {
  test('saca el destino de cada campo de enlace', () => {
    assert.deepEqual(destinosDeCampos(' HYPERLINK "https://example.com/a" \\o "Ver" \n HYPERLINK \\l "titulo" \n hyperlink https://example.org/b '), ['https://example.com/a', 'https://example.org/b'])
  })

  test('una dirección sin protocolo también es un enlace', () => {
    assert.deepEqual(destinosDeCampos('HYPERLINK "www.example.com/pagar"'), ['http://www.example.com/pagar'])
  })

  test('una imagen que se trae de afuera no es un enlace que se toque', () => {
    assert.deepEqual(destinosDeCampos('INCLUDEPICTURE "https://example.com/logo.png" \\d'), [])
    assert.deepEqual(destinosDeCampos('HYPERLINK "https://example.com/a" INCLUDEPICTURE "https://example.com/logo.png" \\d'), ['https://example.com/a'])
  })
})

describe('destinosDeFormulas', () => {
  test('lee la fórmula de una celda, escrita con cualquier separador', () => {
    assert.deepEqual(destinosDeFormulas('<f>HYPERLINK("https://example.com/a","Ver")</f>'), ['https://example.com/a'])
    assert.deepEqual(destinosDeFormulas('table:formula="of:=HYPERLINK(&quot;https://example.com/a&quot;;&quot;Ver&quot;)"'), ['https://example.com/a'])
    assert.deepEqual(destinosDeFormulas('Fecha;"=HYPERLINK(""https://example.com/a"";""Ver"")"'), ['https://example.com/a'])
  })

  test('une una dirección escrita en pedazos', () => {
    assert.deepEqual(destinosDeFormulas('<f>HYPERLINK("https://exa"&amp;"mple.com/a","Ver")</f>'), ['https://example.com/a'])
    assert.deepEqual(destinosDeFormulas('<f>HYPERLINK(CONCATENATE("https://exa","mple.com/a"),"Ver")</f>'), ['https://example.com/a'])
  })

  test('una fórmula sin dirección no trae nada', () => {
    assert.deepEqual(destinosDeFormulas('<f>HYPERLINK(A1,"Ver")</f><f>SUM(A1:A9)</f>'), [])
  })
})

describe('destinosDeAtributos', () => {
  test('mira solo los atributos pedidos', () => {
    const xml = '<a href="https://example.com/a?b=1&amp;c=2"><img src="https://example.com/logo.png"><b datahref="https://example.com/no">'
    assert.deepEqual(destinosDeAtributos(xml, 'href'), ['https://example.com/a?b=1&c=2'])
    assert.deepEqual(destinosDeAtributos(xml, 'href|src'), ['https://example.com/a?b=1&c=2', 'https://example.com/logo.png'])
  })

  test('acepta comillas simples, direcciones sin protocolo y letras escritas como números', () => {
    assert.deepEqual(destinosDeAtributos("<a href='//example.com/a'>", 'href'), ['https://example.com/a'])
    assert.deepEqual(destinosDeAtributos('<a href="&#104;ttps://example.com/a">', 'href'), ['https://example.com/a'])
    assert.deepEqual(destinosDeAtributos('<a href="#abajo"><a href="mailto:ana@example.com"><a href="uno.html">', 'href'), [])
  })

  test('con miles de enlaces corta y no se queda', () => {
    const muchos = Array.from({ length: ENLACES_MAXIMOS + 500 }, (_, i) => `<a href="https://example.com/${i}">`).join('')
    assert.equal(destinosDeAtributos(muchos, 'href').length, ENLACES_MAXIMOS + 1)
  })
})

test('direccionesDelXml no toma como enlaces los nombres del formato', () => {
  const xml = '<hoja xmlns="https://example.com/formato" xmlns:x=\'https://example.com/otro\'><t>Ver https://example.com/a?b=1&amp;c=2</t></hoja>'
  assert.deepEqual(direccionesDelXml(xml), ['https://example.com/a?b=1&c=2'])
})
