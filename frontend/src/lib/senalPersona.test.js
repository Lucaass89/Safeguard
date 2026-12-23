import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { describe, test } from 'node:test'
import { AUSENCIA, ESPERA_CELULAR, MOVIMIENTOS, pareceAutomatico, vigilarPersona, vigilarVuelta } from './senalPersona.js'

const CHROME = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36'
const CELULAR = 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36'

function escuchador() {
  const oyentes = new Map()
  return {
    addEventListener(tipo, oyente) {
      oyentes.set(tipo, [...(oyentes.get(tipo) ?? []), oyente])
    },
    removeEventListener(tipo, oyente) {
      oyentes.set(tipo, (oyentes.get(tipo) ?? []).filter((otro) => otro !== oyente))
    },
    emitir(tipo, evento = {}) {
      for (const oyente of oyentes.get(tipo) ?? []) oyente({ isTrusted: true, ...evento })
    },
    cuantos() {
      return [...oyentes.values()].reduce((suma, lista) => suma + lista.length, 0)
    },
  }
}

function ventanaDePrueba({ tactil = false, webdriver = false, userAgent = tactil ? CELULAR : CHROME, foco = true } = {}) {
  let pulso = null
  const documento = { ...escuchador(), visibilityState: 'visible', hasFocus: () => foco }
  const ventana = {
    ...escuchador(),
    document: documento,
    navigator: { webdriver, userAgent, languages: ['es-AR'] },
    matchMedia: () => ({ matches: tactil }),
    setInterval(funcion, cada) {
      pulso = { funcion, cada }
      return 1
    },
    clearInterval() {
      pulso = null
    },
    pasar(milisegundos) {
      let queda = milisegundos
      while (pulso && queda > 0) {
        const { funcion, cada } = pulso
        queda -= cada
        funcion()
      }
    },
    conReloj: () => pulso !== null,
  }
  return ventana
}

function contar(ventana) {
  const cuenta = { veces: 0 }
  cuenta.dejar = vigilarPersona(ventana, () => {
    cuenta.veces += 1
  })
  return cuenta
}

const mover = (ventana, veces, extra = {}) => {
  for (let i = 0; i < veces; i += 1) ventana.emitir('pointermove', { clientX: 10 + i, clientY: 20, ...extra })
}

describe('un programa que abre el enlace no es una persona', () => {
  test('reconoce los navegadores manejados por un programa y los que revisan enlaces', () => {
    assert.equal(pareceAutomatico({ webdriver: true, userAgent: CHROME, languages: ['es'] }), true)
    assert.equal(pareceAutomatico({ webdriver: false, userAgent: CHROME, languages: [] }), true)
    assert.equal(pareceAutomatico(undefined), true)
    for (const agente of [
      'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/140.0.0.0 Safari/537.36',
      'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
      'Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)',
      'Mozilla/5.0 (Windows NT 6.1; WOW64) SkypeUriPreview Preview/0.5',
      'python-requests/2.32',
      'curl/8.5.0',
    ]) {
      assert.equal(pareceAutomatico({ webdriver: false, userAgent: agente, languages: ['es'] }), true, agente)
    }
  })

  test('no confunde un navegador común con un programa', () => {
    for (const agente of [
      CHROME,
      CELULAR,
      'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1',
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:140.0) Gecko/20100101 Firefox/140.0',
      'Mozilla/5.0 (Linux; Android 11; CUBOT NOTE 20) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Mobile Safari/537.36',
    ]) {
      assert.equal(pareceAutomatico({ webdriver: false, userAgent: agente, languages: ['es-AR'] }), false, agente)
    }
  })

  test('con un programa no queda nada escuchando y ningún gesto cuenta', () => {
    const ventana = ventanaDePrueba({ webdriver: true, tactil: true })
    const cuenta = contar(ventana)
    assert.equal(ventana.cuantos(), 0)
    assert.equal(ventana.conReloj(), false)
    ventana.emitir('pointerdown')
    ventana.emitir('keydown')
    ventana.pasar(ESPERA_CELULAR * 3)
    assert.equal(cuenta.veces, 0)
  })

  test('la foto del sitio que saca SafeLink se anuncia como automática', () => {
    const captura = readFileSync(new URL('../../../api/_lib/capturar.js', import.meta.url), 'utf8')
    assert.match(captura, /'--headless=shell'/)
    assert.doesNotMatch(captura, /AutomationControlled/)
    assert.doesNotMatch(captura, /webdriver/)
  })
})

describe('señales de que hay una persona', () => {
  test('tocar, escribir o girar la rueda alcanzan, y cuentan una sola vez', () => {
    for (const gesto of ['pointerdown', 'touchstart', 'keydown', 'wheel']) {
      const ventana = ventanaDePrueba()
      const cuenta = contar(ventana)
      ventana.emitir(gesto)
      ventana.emitir(gesto)
      mover(ventana, 10)
      assert.equal(cuenta.veces, 1, gesto)
      assert.equal(ventana.cuantos(), 0, gesto)
    }
  })

  test('el mouse cuenta cuando se movió de verdad', () => {
    const ventana = ventanaDePrueba()
    const cuenta = contar(ventana)
    mover(ventana, MOVIMIENTOS - 1)
    ventana.emitir('pointermove', { clientX: 10 + MOVIMIENTOS - 2, clientY: 20 })
    assert.equal(cuenta.veces, 0)
    ventana.emitir('pointermove', { clientX: 300, clientY: 200 })
    assert.equal(cuenta.veces, 1)
  })

  test('un evento inventado por la página no cuenta', () => {
    const ventana = ventanaDePrueba()
    const cuenta = contar(ventana)
    ventana.emitir('pointerdown', { isTrusted: false })
    mover(ventana, 10, { isTrusted: false })
    assert.equal(cuenta.veces, 0)
  })

  test('en una compu, tener la página abierta sin tocar nada no alcanza', () => {
    const ventana = ventanaDePrueba()
    const cuenta = contar(ventana)
    ventana.pasar(ESPERA_CELULAR * 10)
    assert.equal(cuenta.veces, 0)
  })

  test('en un celular cuenta también tenerla unos segundos a la vista', () => {
    const ventana = ventanaDePrueba({ tactil: true })
    const cuenta = contar(ventana)
    ventana.pasar(ESPERA_CELULAR - 500)
    assert.equal(cuenta.veces, 0)
    ventana.pasar(500)
    assert.equal(cuenta.veces, 1)
    assert.equal(ventana.conReloj(), false)
  })

  test('el tiempo escondida o sin foco no suma', () => {
    const escondida = ventanaDePrueba({ tactil: true })
    escondida.document.visibilityState = 'hidden'
    const cuenta = contar(escondida)
    escondida.pasar(ESPERA_CELULAR * 4)
    assert.equal(cuenta.veces, 0)
    escondida.document.visibilityState = 'visible'
    escondida.pasar(ESPERA_CELULAR)
    assert.equal(cuenta.veces, 1)

    const sinFoco = ventanaDePrueba({ tactil: true, foco: false })
    const otra = contar(sinFoco)
    sinFoco.pasar(ESPERA_CELULAR * 4)
    assert.equal(otra.veces, 0)
  })

  test('al dejar de vigilar no queda nada escuchando', () => {
    const ventana = ventanaDePrueba({ tactil: true })
    const cuenta = contar(ventana)
    cuenta.dejar()
    assert.equal(ventana.cuantos(), 0)
    assert.equal(ventana.conReloj(), false)
    ventana.emitir('pointerdown')
    assert.equal(cuenta.veces, 0)
  })
})

describe('volver a la pestaña', () => {
  function vuelta(ausente) {
    let hora = 1000
    const ventana = ventanaDePrueba()
    const documento = ventana.document
    let veces = 0
    const dejar = vigilarVuelta(ventana, () => (veces += 1), () => hora)
    documento.visibilityState = 'hidden'
    documento.emitir('visibilitychange')
    hora += ausente
    documento.visibilityState = 'visible'
    documento.emitir('visibilitychange')
    return { veces: () => veces, dejar, documento }
  }

  test('avisa si la persona se fue un rato y volvió', () => {
    assert.equal(vuelta(AUSENCIA).veces(), 1)
  })

  test('una ida corta, por ejemplo a copiar algo, no interrumpe', () => {
    assert.equal(vuelta(AUSENCIA - 1).veces(), 0)
  })

  test('deja de avisar cuando ya no hace falta', () => {
    const prueba = vuelta(0)
    prueba.dejar()
    assert.equal(prueba.documento.cuantos(), 0)
  })
})
