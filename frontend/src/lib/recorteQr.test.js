import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { lugarEnElTotal, lugarEnPantalla, marcoAlrededor, puntoEnLaImagen, recorteDelCodigo } from './recorteQr.js'

const cerca = (valor, esperado) => assert.ok(Math.abs(valor - esperado) < 0.001, `${valor} no es ${esperado}`)

describe('recorte de la foto del código', () => {
  test('deja aire alrededor del código y queda cuadrado', () => {
    assert.deepEqual(recorteDelCodigo({ x: 0.4, y: 0.4, w: 0.2, h: 0.2 }, 1000, 1000), { x: 350, y: 350, lado: 300 })
  })

  test('no se sale de la imagen cuando el código está en un borde', () => {
    assert.deepEqual(recorteDelCodigo({ x: 0, y: 0.8, w: 0.2, h: 0.2 }, 1000, 1000), { x: 0, y: 700, lado: 300 })
  })

  test('no pide más que el lado más corto de la imagen', () => {
    const recorte = recorteDelCodigo({ x: 0.05, y: 0.05, w: 0.9, h: 0.9 }, 800, 600)
    assert.equal(recorte.lado, 600)
    assert.ok(recorte.x >= 0 && recorte.x + recorte.lado <= 800)
    assert.equal(recorte.y, 0)
  })
})

describe('lugar del código', () => {
  test('pasa del recorte del centro a la imagen entera', () => {
    const lugar = lugarEnElTotal({ x: 0.5, y: 0, w: 0.25, h: 0.5 }, { x: 100, y: 200, ancho: 400, alto: 400 }, 1000, 800)
    cerca(lugar.x, 0.3)
    cerca(lugar.y, 0.25)
    cerca(lugar.w, 0.1)
    cerca(lugar.h, 0.25)
  })

  test('en un visor cuadrado, un video apaisado se corta a los costados', () => {
    const lugar = lugarEnPantalla({ x: 0.5, y: 0.5, w: 0.1, h: 0.2 }, { ancho: 1600, alto: 800 }, { ancho: 400, alto: 400 })
    cerca(lugar.x, 0.5)
    cerca(lugar.y, 0.5)
    cerca(lugar.w, 0.2)
    cerca(lugar.h, 0.2)
  })

  test('una imagen entera deja bandas arriba y abajo', () => {
    const lugar = lugarEnPantalla({ x: 0, y: 0, w: 1, h: 1 }, { ancho: 1600, alto: 800 }, { ancho: 400, alto: 400 }, 'entera')
    cerca(lugar.y, 0.25)
    cerca(lugar.h, 0.5)
  })

  test('el punto que se toca para enfocar vuelve a coordenadas del video', () => {
    const video = { ancho: 1600, alto: 800 }
    const caja = { ancho: 400, alto: 400 }
    cerca(puntoEnLaImagen({ x: 200, y: 200 }, video, caja).x, 0.5)
    cerca(puntoEnLaImagen({ x: 0, y: 0 }, video, caja).x, 0.25)
    cerca(puntoEnLaImagen({ x: 900, y: 900 }, video, caja).y, 1)
  })

  test('el marco deja aire y no se sale del visor', () => {
    const marco = marcoAlrededor({ x: 0.4, y: 0.4, w: 0.2, h: 0.2 }, 0.1)
    assert.deepEqual(marco, { left: '38.00%', top: '38.00%', width: '24.00%', height: '24.00%' })
    const borde = marcoAlrededor({ x: 0, y: 0, w: 1, h: 1 })
    assert.deepEqual(borde, { left: '2.00%', top: '2.00%', width: '96.00%', height: '96.00%' })
  })
})
