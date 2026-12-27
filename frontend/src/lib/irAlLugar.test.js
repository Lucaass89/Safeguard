import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { asomar, crearLugar, dejarLugarAbajo, irAlLugar, mostrarEntero, sinMoverse, verDesdeArriba } from './irAlLugar.js'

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

describe('mostrar algo entero', () => {
  const ventana = {
    innerHeight: 640,
    getComputedStyle: () => ({ scrollMarginTop: '72px', scrollMarginBottom: '96px' }),
  }

  function pieza(offsetHeight) {
    const pedidos = []
    return { pedidos, offsetHeight, scrollIntoView: (opciones) => pedidos.push(opciones) }
  }

  test('si entra con sus márgenes, mueve la página lo menos posible', () => {
    for (const alto of [80, 472]) {
      const elemento = pieza(alto)
      mostrarEntero(elemento, ventana)
      assert.deepEqual(elemento.pedidos, [{ block: 'nearest', behavior: 'auto' }])
    }
  })

  test('si no entra, se ve desde el comienzo', () => {
    const elemento = pieza(473)
    mostrarEntero(elemento, ventana, 'smooth')
    assert.deepEqual(elemento.pedidos, [{ block: 'start', behavior: 'smooth' }])
  })

  test('sin márgenes compara contra toda la pantalla', () => {
    const elemento = pieza(640)
    mostrarEntero(elemento, { innerHeight: 640, getComputedStyle: () => ({ scrollMarginTop: '', scrollMarginBottom: '' }) })
    assert.equal(elemento.pedidos[0].block, 'nearest')
  })
})

describe('dejar lugar abajo para lo que viene', () => {
  const ventana = {
    innerHeight: 640,
    getComputedStyle: () => ({ scrollMarginTop: '76px', scrollMarginBottom: '150px' }),
  }

  function pieza(top, alto = 50) {
    const pedidos = []
    return {
      pedidos,
      getBoundingClientRect: () => ({ top, bottom: top + alto }),
      scrollIntoView: (opciones) => pedidos.push(opciones),
    }
  }

  test('no mueve la página si se ve y la respuesta entra debajo', () => {
    for (const top of [76, 200]) {
      const elemento = pieza(top)
      dejarLugarAbajo(elemento, 240, ventana)
      assert.deepEqual(elemento.pedidos, [])
    }
  })

  test('la lleva arriba si quedó tapada o no hay lugar para la respuesta', () => {
    for (const top of [-300, 20, 201, 480, 900]) {
      const elemento = pieza(top)
      dejarLugarAbajo(elemento, 240, ventana)
      assert.deepEqual(elemento.pedidos, [{ block: 'start' }])
    }
  })
})

describe('asomar lo que cambió más abajo', () => {
  function pantalla() {
    const movidas = []
    return {
      movidas,
      innerHeight: 640,
      getComputedStyle: () => ({ scrollMarginTop: '0px', scrollMarginBottom: '96px' }),
      scrollBy: (opciones) => movidas.push(opciones),
    }
  }

  test('sube la página lo justo para que se vea el comienzo', () => {
    const larga = pantalla()
    asomar({ getBoundingClientRect: () => ({ top: 500, height: 900 }) }, 160, larga)
    assert.deepEqual(larga.movidas, [{ top: 116 }])
    const corta = pantalla()
    asomar({ getBoundingClientRect: () => ({ top: 600, height: 40 }) }, 160, corta)
    assert.deepEqual(corta.movidas, [{ top: 96 }])
  })

  test('no se mueve si ya se veía', () => {
    for (const top of [-200, 0, 384]) {
      const ventana = pantalla()
      asomar({ getBoundingClientRect: () => ({ top, height: 900 }) }, 160, ventana)
      assert.deepEqual(ventana.movidas, [])
    }
  })
})

describe('lo que se toca queda donde estaba', () => {
  function tocar(antes, despues) {
    const movidas = []
    let top = antes
    const elemento = { getBoundingClientRect: () => ({ top }) }
    sinMoverse(elemento, () => (top = despues), { scrollBy: (opciones) => movidas.push(opciones) })
    return movidas
  }

  test('sigue lo que se corrió cuando se achica lo de arriba', () => {
    assert.deepEqual(tocar(407, -5113), [{ top: -5520 }])
    assert.deepEqual(tocar(407, 600), [{ top: 193 }])
  })

  test('no toca la página si no se corrió', () => {
    assert.deepEqual(tocar(407, 407), [])
  })
})
