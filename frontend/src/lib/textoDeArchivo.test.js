import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { leerTextoDeArchivo } from './textoDeArchivo.js'

const MALO = 'http://galicia-validar.xyz/login'

describe('una agenda o un contacto', () => {
  test('junta los renglones partidos y saca las barras', () => {
    const leido = leerTextoDeArchivo('BEGIN:VEVENT\r\nDESCRIPTION:Confirmá\\, por favor\\, en http://galicia-va\r\n lidar.xyz/login\\nGracias\r\nEND:VEVENT', 'ics')
    assert.match(leido.texto, /Confirmá, por favor, en http:\/\/galicia-validar\.xyz\/login\nGracias/)
    assert.deepEqual(leido.enlaces, [MALO])
    assert.equal(leido.esMensaje, false)
  })

  test('la página de la zona horaria no es un enlace del evento', () => {
    assert.deepEqual(leerTextoDeArchivo('BEGIN:VTIMEZONE\r\nTZURL:http://tzurl.org/zoneinfo/America/Buenos_Aires\r\nEND:VTIMEZONE', 'ics').enlaces, [])
  })

  test('varias direcciones separadas por barras no se pegan en una sola', () => {
    const leido = leerTextoDeArchivo('ATTACH:https://example.com/a.jpg\\;200\\;150\\,https://example.com/b.jpg\\;300', 'ics')
    assert.deepEqual(leido.enlaces, ['https://example.com/a.jpg', 'https://example.com/b.jpg'])
  })
})

describe('una planilla de texto', () => {
  test('cada celda va separada, con el separador que use', () => {
    for (const signo of [',', ';', '\t', '|']) {
      const leido = leerTextoDeArchivo(['Empresa', 'Sitio', 'Saldo'].join(signo) + '\n' + ['Pinturas', 'https://example.com', '300'].join(signo), 'csv')
      assert.deepEqual(leido.enlaces, ['https://example.com'], signo)
      assert.equal(leido.texto.split('\n')[1].split('\t').length, 3, signo)
    }
  })

  test('lo que va entre comillas queda entero', () => {
    const { texto } = leerTextoDeArchivo('a,b,c\n1,"Hola, Ana",2\n3,4,5', 'csv')
    assert.match(texto, /Hola, Ana/)
  })

  test('el enlace de una fórmula', () => {
    assert.ok(leerTextoDeArchivo(`Fecha;Detalle\n1/1/2026;"=HYPERLINK(""${MALO}"";""Ver"")"\n`, 'csv').enlaces.includes(MALO))
    assert.ok(leerTextoDeArchivo('Fecha;Detalle\n1/1/2026;=HYPERLINK("http://galicia-va"&"lidar.xyz/login";"Ver")\n', 'csv').enlaces.includes(MALO))
  })
})

describe('datos en JSON o XML', () => {
  test('el JSON se lee sin sus barras', () => {
    const leido = leerTextoDeArchivo(JSON.stringify({ nota: 'Uno\nDos', sitio: MALO }).replaceAll('/', '\\/').replace('Uno', '\\u0055no'), 'texto')
    assert.match(leido.texto, /Uno\nDos/)
    assert.deepEqual(leido.enlaces, [MALO])
    assert.equal(leido.esMensaje, false)
  })

  test('del XML cuenta lo escrito y los enlaces, no los nombres del formato', () => {
    const xml = `<?xml version="1.0"?><cfe:Factura xmlns:cfe="http://example.gov.ar/formato" xsi:schemaLocation="http://example.gov.ar/formato a.xsd"><nombre>Ana &amp; Beto</nombre><nota><![CDATA[Ver ${MALO}]]></nota><a href="https://example.com/a"/></cfe:Factura>`
    const leido = leerTextoDeArchivo(xml, 'texto')
    assert.deepEqual([...leido.enlaces].sort(), [MALO, 'https://example.com/a'])
    assert.match(leido.texto, /Ana & Beto/)
    assert.doesNotMatch(leido.texto, /formato/)
  })
})

test('lo demás es un mensaje y queda como está', () => {
  for (const texto of [`Hola, entrá en ${MALO} cuando puedas`, '[12/3/26 10:15] Ana: hola', '<3 te quiero', '{ hola }', '']) {
    const leido = leerTextoDeArchivo(texto, 'texto')
    assert.equal(leido.esMensaje, true, texto)
    assert.equal(leido.texto, texto)
  }
})
