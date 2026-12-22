import assert from 'node:assert/strict'
import { test } from 'node:test'
import { inicialDe, partesDelHost, textoDeEspera, tipoDeVista } from './vistaPrevia.js'

test('tipoDeVista elige el dibujo según lo que se revisó', () => {
  assert.equal(tipoDeVista({ contenido: 'mensaje', texto: 'hola' }), 'mensaje')
  assert.equal(tipoDeVista({ contenido: 'mensaje', texto: '  ' }), null)
  assert.equal(tipoDeVista({ contenido: 'correo', correo: {} }), 'correo')
  assert.equal(tipoDeVista({ contenido: 'pdf', paginas: { lista: [{ imagen: 'data:' }] }, archivo: {} }), 'pdf')
  assert.equal(tipoDeVista({ contenido: 'pdf', paginas: { lista: [], fallo: 'protegido' }, archivo: { nombre: 'a.pdf' } }), 'archivo')
  assert.equal(tipoDeVista({ contenido: 'archivo', archivo: { nombre: 'a.zip' } }), 'archivo')
  assert.equal(tipoDeVista({ contenido: 'mensaje', url: 'mensaje-whatsapp' }), null)
  assert.equal(tipoDeVista({ url: 'https://a.example.net/' }), null)
  assert.equal(tipoDeVista(null), null)
})

test('partesDelHost separa el dominio de verdad de lo que va adelante', () => {
  assert.deepEqual(partesDelHost('https://www.galicia.com.ar.acceso.example.net/x'), { sub: 'galicia.com.ar.acceso.', dominio: 'example.net' })
  assert.deepEqual(partesDelHost('https://www.galicia.ar/'), { sub: '', dominio: 'galicia.ar' })
  assert.deepEqual(partesDelHost('https://banco.com.ar/'), { sub: '', dominio: 'banco.com.ar' })
  assert.deepEqual(partesDelHost('http://10.0.0.1/'), { sub: '', dominio: '10.0.0.1' })
  assert.deepEqual(partesDelHost('cualquiera'), { sub: '', dominio: 'cualquiera' })
})

test('inicialDe', () => {
  assert.equal(inicialDe('  «Banco Aurora»'), 'B')
  assert.equal(inicialDe('ñandú'), 'Ñ')
  assert.equal(inicialDe(''), '?')
})

test('textoDeEspera cambia si el sitio tarda', () => {
  assert.match(textoDeEspera(0), /Abriendo/)
  assert.match(textoDeEspera(5000), /termine de cargar/)
  assert.match(textoDeEspera(20_000), /tardando/)
})
