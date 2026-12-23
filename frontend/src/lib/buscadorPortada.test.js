import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { leerPhishingReal } from '../../eval/casos.js'
import { respuestaDelBuscador } from './buscadorPortada.js'

describe('el buscador sin cuenta', () => {
  test('dice "Seguro" solo si es un sitio oficial, y nombra de quién es', () => {
    assert.deepEqual(respuestaDelBuscador('https://www.mercadolibre.com.ar/ofertas'), {
      nivel: 'verde',
      detalle: '',
      etiqueta: 'Seguro',
      frase: 'Es la dirección oficial de Mercado Libre.',
    })
    assert.equal(
      respuestaDelBuscador('https://hb.redlink.com.ar/bna/login.htm').frase,
      'Es la dirección oficial de Red Link, donde varios bancos tienen su home banking.',
    )
  })

  test('un sitio que no conocemos es verde, pero no promete que sea seguro', () => {
    assert.deepEqual(respuestaDelBuscador('panaderialaesquina.com.ar'), {
      nivel: 'verde',
      etiqueta: 'Sin señales de riesgo',
      frase: 'No vimos nada raro en la dirección.',
      detalle: 'Eso no alcanza para decir que sea seguro: fijate que sea el sitio que buscabas.',
    })
  })

  test('si vio algo, lo muestra y no dice que no vio nada raro', () => {
    const falso = respuestaDelBuscador('coinbase.com.ticket-94.id/login.php')
    assert.equal(falso.nivel, 'verde')
    assert.equal(falso.etiqueta, 'Sin señales fuertes')
    assert.equal(falso.frase, 'Hay un detalle para mirar.')
    assert.match(falso.detalle, /página para entrar/)
  })

  test('con mil sitios de phishing reales, ninguno sale como "Seguro"', () => {
    const respuestas = leerPhishingReal().map(respuestaDelBuscador).filter(Boolean)
    assert.ok(respuestas.length > 900)
    for (const { nivel, etiqueta, frase, detalle } of respuestas) {
      assert.notEqual(etiqueta, 'Seguro')
      assert.ok(detalle)
      if (nivel === 'verde') assert.equal(etiqueta === 'Sin señales de riesgo', /nada raro/.test(frase))
    }
  })

  test('los otros colores dicen qué hacer y el motivo', () => {
    const rojo = respuestaDelBuscador('https://mercadolibre-pagos-verificar.com/login')
    assert.equal(`${rojo.nivel} ${rojo.etiqueta} ${rojo.frase}`, 'rojo Peligroso No lo abras.')
    assert.match(rojo.detalle, /Mercado Libre/)
    const amarillo = respuestaDelBuscador('http://ejemplo.com.ar/ingresar')
    assert.equal(`${amarillo.nivel} ${amarillo.etiqueta}`, 'amarillo Precaución')
    assert.ok(amarillo.detalle)
    const gris = respuestaDelBuscador('https://bit.ly/3xYz')
    assert.equal(`${gris.nivel} ${gris.etiqueta} ${gris.frase}`, 'gris Sin verificar No lo podemos revisar solo con la dirección.')
    assert.match(gris.detalle, /acortador/)
  })

  test('un enlace envuelto se revisa por el sitio al que lleva', () => {
    const deOutlook = (direccion) => respuestaDelBuscador(`https://nam12.safelinks.protection.outlook.com/?url=${encodeURIComponent(direccion)}&data=05`)
    const desconocido = respuestaDelBuscador('https://www.google.com/url?q=https://panaderialaesquina.com.ar/')
    assert.equal(desconocido.etiqueta, 'Sin señales de riesgo')
    assert.match(desconocido.detalle, /El enlace lleva a panaderialaesquina\.com\.ar\.$/)
    const falso = deOutlook('https://mercadolibre-pagos-verificar.com/login')
    assert.equal(falso.etiqueta, 'Peligroso')
    assert.match(falso.detalle, /El enlace lleva a mercadolibre-pagos-verificar\.com\.$/)
    const oficial = deOutlook('https://www.mercadolibre.com.ar/ofertas')
    assert.equal(oficial.etiqueta, 'Seguro')
    assert.equal(oficial.frase, 'Es la dirección oficial de Mercado Libre.')
  })

  test('una práctica de PhishGuard no sale como "Seguro"', () => {
    const practica = respuestaDelBuscador('https://safeguard-ar.vercel.app/simulacion/2f0c8f1e-5d0a-4a55-9b0e-1d3a5c7e9f10')
    assert.equal(practica.nivel, 'gris')
    assert.equal(practica.etiqueta, 'Sin verificar')
  })

  test('lo que no es una dirección no da ningún color', () => {
    for (const texto of ['', '   ', null, undefined, 'hola, cambié de número']) assert.equal(respuestaDelBuscador(texto), null, String(texto))
  })
})
