import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { analizarWhatsapp } from './analisisWhatsapp.js'
import { numerosDe } from './marcasVista.js'
import { motivosOrdenados } from './veredicto.js'
import { puntosAlAbrir, sitioDeDireccion, tramosConPistas, vistaDelEnlace } from './vistaEnlaces.js'

const MENSAJE = 'Banco Galicia: detectamos un ingreso extraño. Confirmá tu clave en http://galicia-verificar.xyz/login ahora o se bloquea tu cuenta.'

function revisar(texto) {
  const resultado = analizarWhatsapp(texto)
  return { resultado, numeros: numerosDe(motivosOrdenados(resultado.motivos, resultado.senales)) }
}

describe('tramosConPistas', () => {
  test('los tramos juntos dan el mensaje original', () => {
    const { resultado, numeros } = revisar(MENSAJE)
    const tramos = tramosConPistas(resultado.texto, resultado, numeros)
    assert.equal(tramos.map((tramo) => tramo.texto).join(''), MENSAJE)
  })

  test('el enlace peligroso queda marcado con su dominio y su número', () => {
    const { resultado, numeros } = revisar(MENSAJE)
    const enlace = tramosConPistas(resultado.texto, resultado, numeros).find((tramo) => tramo.enlace)
    assert.equal(enlace.texto, 'http://galicia-verificar.xyz/login')
    assert.equal(enlace.enlace.host, 'galicia-verificar.xyz')
    assert.equal(enlace.enlace.nivel, 'rojo')
    assert.ok(enlace.numero >= 1)
  })

  test('una pista que abarca el enlace se corta y no lo pisa', () => {
    const texto = 'Entrá a https://sitio.example.net/x y poné tu clave'
    const resultado = { nivel: 'rojo', enlaces: [], evidencias: [{ desde: 0, hasta: texto.length, texto: 'Pide tu clave.' }] }
    const tramos = tramosConPistas(texto, resultado, numerosDe(['Pide tu clave.']))
    assert.equal(tramos.map((tramo) => tramo.texto).join(''), texto)
    assert.deepEqual(
      tramos.map((tramo) => [tramo.texto, Boolean(tramo.enlace), tramo.numero]),
      [
        ['Entrá a ', false, null],
        ['https://sitio.example.net/x', true, 1],
        [' y poné tu clave', false, 1],
      ],
    )
  })

  test('en un mensaje tranquilo el enlace no se pinta de rojo', () => {
    const { resultado, numeros } = revisar('Mirá la nota: https://www.infobae.com/nota')
    const enlace = tramosConPistas(resultado.texto, resultado, numeros).find((tramo) => tramo.enlace)
    assert.equal(enlace.enlace.nivel, 'gris')
  })

  test('sin texto no hay tramos', () => {
    assert.deepEqual(tramosConPistas('', null, new Map()), [])
  })
})

describe('puntosAlAbrir', () => {
  const url = 'https://cuentas-ejemplo.net/entrar'
  const extra = { destino: url, cadena: [url], dominio: 'cuentas-ejemplo.net', formulario_clave: true, edad_dias: 3, titulo: 'Entrar' }

  test('el enlace que abrió el servidor toma el color de lo que se vio adentro', () => {
    const resultado = { nivel: 'rojo', enlaces: [], revision: { url, extra } }
    assert.ok(puntosAlAbrir('www.cuentas-ejemplo.net', resultado) >= 55)
    assert.equal(vistaDelEnlace(url, resultado, new Map()).nivel, 'rojo')
    assert.equal(vistaDelEnlace('https://otra-cosa.example.net/', resultado, new Map()).nivel, 'gris')
  })

  test('sin haberlo abierto no suma nada', () => {
    assert.equal(puntosAlAbrir('cuentas-ejemplo.net', { nivel: 'gris' }), 0)
    assert.equal(puntosAlAbrir('cuentas-ejemplo.net', { nivel: 'gris', revision: { url, extra: { fallo: 'tiempo' } } }), 0)
  })
})

describe('vistaDelEnlace', () => {
  test('saca el envoltorio y muestra el sitio de verdad', () => {
    const vista = vistaDelEnlace('https://www.google.com/url?q=https://robo.example.net/x', { nivel: 'verde', enlaces: [] }, new Map())
    assert.equal(vista.host, 'robo.example.net')
  })

  test('lo que no es un sitio no se muestra', () => {
    assert.equal(sitioDeDireccion('no es una direccion'), null)
    assert.equal(vistaDelEnlace('mailto:hola@example.net', { nivel: 'verde' }, new Map()), null)
  })
})
