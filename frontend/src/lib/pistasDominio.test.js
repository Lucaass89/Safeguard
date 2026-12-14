import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { pistasDominio } from './pistasDominio.js'

const MARCA = 'Usa el nombre de Mercado Libre, pero no es su dominio oficial (mercadolibre.com.ar).'
const SENUELO = 'El nombre del sitio incluye "pagos", una palabra que usan las páginas truchas para parecer un trámite oficial.'
const RUTA = 'La dirección abre una página para entrar, verificar o recuperar una cuenta. En un sitio que no es el oficial, eso sirve para robar la clave.'

describe('las partes de la dirección que nombra cada motivo', () => {
  test('marca el nombre de la marca y la palabra citada con el número de su motivo', () => {
    assert.deepEqual(pistasDominio('mercadolibre-pagos-verificar.com', [MARCA, SENUELO, RUTA]), [
      { texto: 'mercadolibre', numero: 1 },
      { texto: '-' },
      { texto: 'pagos', numero: 2 },
      { texto: '-verificar.com' },
    ])
  })

  test('el número sigue el orden de los motivos aunque cambie el de la dirección', () => {
    const tramos = pistasDominio('pagos-mercadolibre.com', [SENUELO, MARCA])
    assert.deepEqual(
      tramos.filter((tramo) => tramo.numero).map((tramo) => [tramo.texto, tramo.numero]),
      [
        ['pagos', 1],
        ['mercadolibre', 2],
      ],
    )
  })

  test('marca la terminación solo si está al final', () => {
    assert.deepEqual(pistasDominio('envios-retenidos-ar.top', ['El final .top se usa mucho en sitios truchos.']), [
      { texto: 'envios-retenidos-ar' },
      { texto: '.top', numero: 1 },
    ])
    assert.deepEqual(pistasDominio('top.example.com', ['El final .top se usa mucho en sitios truchos.']), [{ texto: 'top.example.com' }])
  })

  test('respeta mayúsculas de la dirección y no pisa una marca con otra', () => {
    const tramos = pistasDominio('Banco-Pagos.com', ['La dirección usa una palabra de urgencia o de premio ("pagos").', 'El nombre del sitio incluye "pagos", una palabra que usan las páginas truchas para parecer un trámite oficial.'])
    assert.deepEqual(tramos, [{ texto: 'Banco-' }, { texto: 'Pagos', numero: 1 }, { texto: '.com' }])
  })

  test('el prefijo falso se marca al principio', () => {
    assert.deepEqual(pistasDominio('ww.banco.com', ['Empieza con "ww." en vez de "www.", un truco para que parezca una dirección real.']), [
      { texto: 'ww.', numero: 1 },
      { texto: 'banco.com' },
    ])
  })

  test('sin motivos que nombren la dirección, queda entera y sin número', () => {
    assert.deepEqual(pistasDominio('ejemplo.com', [RUTA]), [{ texto: 'ejemplo.com' }])
    assert.deepEqual(pistasDominio('ejemplo.com', ['El dominio "ejemplo.com" es nuevo.']), [{ texto: 'ejemplo.com' }])
    assert.deepEqual(pistasDominio('', [MARCA]), [])
    assert.deepEqual(pistasDominio(null), [])
  })
})
