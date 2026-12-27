import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { crearLugar, irAlLugar, verDesdeArriba } from './irAlLugar.js'

function ventanaDePrueba({ alto }) {
  const ventana = new EventTarget()
  let cuadros = []
  let ahora = 0
  return Object.assign(ventana, {
    alto,
    scrollY: 0,
    scrollTo(x, y) {
      ventana.scrollY = Math.min(y, ventana.alto)
    },
    performance: { now: () => ahora },
    requestAnimationFrame: (tarea) => cuadros.push(tarea),
    cancelAnimationFrame: () => {
      cuadros = []
    },
    pasar(ms = 16) {
      ahora += ms
      const listos = cuadros
      cuadros = []
      listos.forEach((tarea) => tarea())
      return cuadros.length
    },
  })
}

describe('volver al lugar de la página', () => {
  test('si la página ya es larga va directo', () => {
    const ventana = ventanaDePrueba({ alto: 2000 })
    irAlLugar(ventana, 900)
    assert.equal(ventana.scrollY, 900)
    assert.equal(ventana.pasar(), 0)
  })

  test('si todavía se está cargando espera a que haya lugar', () => {
    const ventana = ventanaDePrueba({ alto: 100 })
    irAlLugar(ventana, 900)
    assert.equal(ventana.scrollY, 100)
    ventana.pasar()
    ventana.alto = 1500
    ventana.pasar()
    assert.equal(ventana.scrollY, 900)
    assert.equal(ventana.pasar(), 0)
  })

  test('deja de insistir si la persona se mueve, si se va o si pasa el tiempo', () => {
    const conGesto = ventanaDePrueba({ alto: 100 })
    irAlLugar(conGesto, 900)
    conGesto.dispatchEvent(new Event('touchstart'))
    conGesto.alto = 1500
    conGesto.pasar()
    assert.equal(conGesto.scrollY, 100)

    const conSalida = ventanaDePrueba({ alto: 100 })
    irAlLugar(conSalida, 900)()
    conSalida.alto = 1500
    conSalida.pasar()
    assert.equal(conSalida.scrollY, 100)

    const tarde = ventanaDePrueba({ alto: 100 })
    irAlLugar(tarde, 900)
    assert.equal(tarde.pasar(5000), 0)
  })

  test('recuerda de dónde salió una sola vez', () => {
    const ventana = ventanaDePrueba({ alto: 2000 })
    const lugar = crearLugar(ventana)
    assert.equal(lugar.tomar(), 0)
    ventana.scrollTo(0, 700)
    lugar.guardar()
    ventana.scrollTo(0, 0)
    assert.equal(lugar.tomar(), 700)
    assert.equal(lugar.tomar(), 0)
  })
})

describe('mostrar algo desde su comienzo', () => {
  const ventana = { getComputedStyle: () => ({ scrollMarginTop: '96px' }) }

  function pieza(top) {
    const pedidos = []
    return { pedidos, getBoundingClientRect: () => ({ top }), scrollIntoView: (opciones) => pedidos.push(opciones) }
  }

  test('sube si el comienzo quedó arriba o tapado por la cabecera', () => {
    for (const top of [-800, 0, 40]) {
      const elemento = pieza(top)
      verDesdeArriba(elemento, ventana)
      assert.deepEqual(elemento.pedidos, [{ block: 'start' }])
    }
  })

  test('no mueve la página si el comienzo ya se ve', () => {
    for (const top of [96, 300]) {
      const elemento = pieza(top)
      verDesdeArriba(elemento, ventana)
      assert.deepEqual(elemento.pedidos, [])
    }
  })

  test('sin margen toma el borde de la pantalla', () => {
    const elemento = pieza(10)
    verDesdeArriba(elemento, { getComputedStyle: () => ({ scrollMarginTop: '' }) })
    assert.deepEqual(elemento.pedidos, [])
  })
})
