import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { describe, test } from 'node:test'
import { crearAtras, cuidarElLugar } from './atras.js'

function ventanaDePrueba() {
  const oyentes = []
  const saltos = []
  return {
    saltos,
    addEventListener: (tipo, fn, captura) => oyentes.push({ tipo, fn, captura }),
    history: { go: (cuanto) => saltos.push(cuanto) },
    oyentes,
    atras() {
      let frenado = false
      const evento = {
        stopImmediatePropagation() {
          frenado = true
        },
      }
      oyentes.forEach(({ fn }) => fn(evento))
      return frenado
    },
  }
}

describe('el botón Atrás del celular', () => {
  test('sin nada abierto, cambia de pantalla como siempre', () => {
    const ventana = ventanaDePrueba()
    crearAtras(ventana)
    assert.equal(ventana.atras(), false)
    assert.deepEqual(ventana.saltos, [])
  })

  test('con un cuadro abierto lo cierra y se queda en la misma pantalla', () => {
    const ventana = ventanaDePrueba()
    const abrir = crearAtras(ventana)
    let cerrados = 0
    const sacar = abrir(() => {
      cerrados += 1
    })
    assert.equal(ventana.atras(), true)
    assert.equal(cerrados, 1)
    assert.deepEqual(ventana.saltos, [1])
    assert.equal(ventana.atras(), true, 'la vuelta a la misma pantalla tampoco llega a las rutas')
    assert.equal(cerrados, 1)
    sacar()
    assert.equal(ventana.atras(), false)
  })

  test('cierra primero lo último que se abrió', () => {
    const ventana = ventanaDePrueba()
    const abrir = crearAtras(ventana)
    const cerrados = []
    const sacarUno = abrir(() => cerrados.push('resultado'))
    const sacarDos = abrir(() => cerrados.push('foto'))
    ventana.atras()
    ventana.atras()
    sacarDos()
    ventana.atras()
    ventana.atras()
    sacarUno()
    assert.deepEqual(cerrados, ['foto', 'resultado'])
  })

  test('en la app el navegador no mueve la pantalla por su cuenta', () => {
    const app = { history: { scrollRestoration: 'auto' } }
    cuidarElLugar(app, true)
    assert.equal(app.history.scrollRestoration, 'manual')
    const web = { history: { scrollRestoration: 'auto' } }
    cuidarElLugar(web, false)
    assert.equal(web.history.scrollRestoration, 'auto')
    cuidarElLugar({ history: {} }, true)
    cuidarElLugar(undefined, true)
  })

  test('escucha antes que las rutas', () => {
    const ventana = ventanaDePrueba()
    crearAtras(ventana)
    assert.equal(ventana.oyentes[0].tipo, 'popstate')
    assert.equal(ventana.oyentes[0].captura, true)
    const principal = readFileSync(new URL('../main.jsx', import.meta.url), 'utf8')
    assert.ok(principal.indexOf('./lib/atras.js') !== -1)
    assert.ok(principal.indexOf('./lib/atras.js') < principal.indexOf('react-router'))
  })
})
