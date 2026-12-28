import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { analizar } from './analisis.js'
import { analizarWhatsapp } from './analisisWhatsapp.js'
import { analizarDireccion, enlaceConfiable, enlaceDeContacto, leerMensaje } from './lecturaMensaje.js'
import { ENLACES_MAXIMOS } from './ordenes.js'
import { veredictoDe } from './veredicto.js'

describe('de quién es el enlace de un mensaje', () => {
  test('el sitio de una marca y los .gob.ar son confiables', () => {
    assert.equal(enlaceConfiable(analizar('https://www.mercadopago.com.ar/ayuda')), true)
    assert.equal(enlaceConfiable(analizar('https://www.argentina.gob.ar/anses')), true)
    assert.equal(enlaceConfiable(analizar('https://turnos-anses.top')), false)
  })

  test('una página armada en una plataforma no lo es, aunque la plataforma sea conocida', () => {
    assert.equal(enlaceConfiable(analizar('https://sites.google.com/view/anses')), false)
  })

  test('un sitio popular lo es solo si el servidor lo confirmó para esa misma dirección', () => {
    const enlace = analizar('https://accounts.spotify.com/password-reset')
    assert.equal(enlaceConfiable(enlace), false)
    const abierto = { de: enlace.url, destino: enlace.url, puesto_popular: 80, fallo: null }
    assert.equal(enlaceConfiable(enlace, abierto), true)
    assert.equal(enlaceConfiable(enlace, { ...abierto, de: 'https://otra.com/' }), false)
    assert.equal(enlaceConfiable(enlace, { ...abierto, fallo: 'tiempo' }), false)
  })

  test('un popular que manda a otro dominio deja de serlo', () => {
    const enlace = analizar('https://accounts.spotify.com/x')
    assert.equal(enlaceConfiable(enlace, { de: enlace.url, destino: 'https://premios.top/', puesto_popular: 80, fallo: null }), false)
  })

  test('los enlaces para seguir un chat no cuentan como un sitio', () => {
    assert.equal(enlaceDeContacto(analizar('https://wa.me/5491123456789')), true)
    assert.equal(leerMensaje('Escribime a https://wa.me/5491123456789').tipo, 'ninguno')
  })
})

describe('mensaje releído con el destino', () => {
  const texto = 'Mercado Libre: tu paquete está retenido, seguilo acá https://bit.ly/3xYz'

  test('un acortador que termina en el sitio oficial se calma', () => {
    const antes = analizarWhatsapp(texto)
    const [enlace] = antes.enlaces
    const despues = analizarWhatsapp(texto, {
      abierto: { de: enlace.url, destino: 'https://www.mercadolibre.com.ar/compras', puesto_popular: null, fallo: null },
    })
    assert.equal(antes.nivel, 'rojo')
    assert.ok(despues.puntuacion < antes.puntuacion)
    assert.equal(despues.motivos.some((motivo) => /no es de su sitio/.test(motivo)), false)
  })
})

describe('entrar con tu cuenta', () => {
  test('en el documento de un servicio conocido es lo normal', () => {
    for (const texto of [
      'Entrá con tu cuenta de Google a este documento: https://docs.google.com/document/d/1abc/edit',
      'Iniciá sesión con tu cuenta para ver la planilla https://docs.google.com/spreadsheets/d/1abc',
    ]) {
      const resultado = analizarWhatsapp(texto)
      assert.equal(resultado.nivel, 'gris', texto)
      assert.deepEqual(resultado.pide, [], texto)
    }
  })

  test('si pide la clave o la página la arma cualquiera, sigue en rojo', () => {
    for (const texto of [
      'Completá el formulario con tu usuario y contraseña https://docs.google.com/forms/d/e/1FAI/viewform',
      'Iniciá sesión con tu cuenta en https://sites.google.com/view/ingreso-clientes',
    ]) {
      const resultado = analizarWhatsapp(texto)
      assert.equal(resultado.nivel, 'rojo', texto)
      assert.ok(resultado.pide.includes('clave'), texto)
    }
  })
})

test('un enlace escrito camuflado suma', () => {
  const { extras } = leerMensaje('entrá a banco-seguro punto com')
  assert.deepEqual(extras.map((senal) => senal.id), ['msj_enlace_camuflado'])
  assert.deepEqual(leerMensaje('entrá a banco-seguro.com').extras, [])
})

test('un mensaje nunca dice «Seguro», aunque el enlace sea oficial', () => {
  const resultado = analizarWhatsapp('Mirá la oferta https://www.mercadolibre.com.ar/ofertas')
  assert.equal(resultado.nivel, 'verde')
  assert.equal(veredictoDe(resultado).clave, 'sin_senales')
  assert.equal(veredictoDe({ ...resultado, contenido: null }).clave, 'seguro')
})

describe('un mensaje con varios enlaces', () => {
  test('van primero los que más dudas dan y después los que no se conocen', () => {
    const { enlaces, peor } = leerMensaje('https://www.argentina.gob.ar/anses https://sitio-comun.com/a http://galicia-validar.xyz/login')
    assert.deepEqual(enlaces.map((enlace) => enlace.host), ['galicia-validar.xyz', 'sitio-comun.com', 'www.argentina.gob.ar'])
    assert.equal(peor.host, 'galicia-validar.xyz')
  })

  test('el que se eligió para abrir va adelante y decide', () => {
    const url = 'https://sitio-comun.com/a'
    const { enlaces, peor } = leerMensaje(`http://galicia-validar.xyz/login ${url}`, { abierto: { de: url, destino: url, puesto_popular: null, fallo: null } })
    assert.equal(enlaces[0].url, url)
    assert.equal(peor.url, url)
  })

  test('uno que ya se cerró aparte se muestra como quedó', () => {
    const url = 'https://bit.ly/abc'
    const cerrado = { ...analizar(url), puntuacion: 90, nivel: 'rojo', motivos: ['El dominio malo.com ya fue denunciado.'] }
    const { enlaces } = leerMensaje(`https://sitio-comun.com/a ${url}`, { abierto: { de: 'https://sitio-comun.com/a', destino: 'https://sitio-comun.com/a', fallo: null, otros: new Map([[url, { destino: 'https://malo.com/', fallo: null, cerrado }]]) } })
    assert.equal(enlaces.find((enlace) => enlace.url === url), cerrado)
  })

  test('avisa cuando hay más de los que se pueden mirar', () => {
    const texto = (cuantos) => Array.from({ length: cuantos }, (_, i) => `https://sitio-comun.com/${i}`).join(' ')
    assert.equal(leerMensaje(texto(ENLACES_MAXIMOS)).sobran, false)
    const { enlaces, sobran } = leerMensaje(texto(ENLACES_MAXIMOS + 1))
    assert.equal(sobran, true)
    assert.equal(enlaces.length, ENLACES_MAXIMOS)
  })
})

test('analizarDireccion da lo mismo que analizar y no repite la cuenta', () => {
  const url = 'https://sitio-comun.com/una-sola-vez'
  assert.deepEqual(analizarDireccion(url), analizar(url))
  assert.equal(analizarDireccion(url), analizarDireccion(url))
  assert.equal(analizarDireccion(''), null)
})
