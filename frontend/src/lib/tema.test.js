import assert from 'node:assert/strict'
import { afterEach, describe, test } from 'node:test'

const GLOBALES = ['window', 'document', 'localStorage', 'navigator']
const originales = new Map(GLOBALES.map((nombre) => [nombre, Object.getOwnPropertyDescriptor(globalThis, nombre)]))

function poner(nombre, valor) {
  Object.defineProperty(globalThis, nombre, { value: valor, configurable: true, writable: true })
}

function armar({ agente = 'Mozilla/5.0', guardado = null, oscuro = true } = {}) {
  const almacen = new Map(guardado ? [['sg-tema', guardado]] : [])
  const oyentes = new Set()
  const media = {
    matches: oscuro,
    addEventListener: (_, funcion) => oyentes.add(funcion),
    removeEventListener: (_, funcion) => oyentes.delete(funcion),
  }
  const raiz = { dataset: {} }
  const pedidos = []
  const avisos = []
  poner('navigator', { userAgent: agente })
  poner('localStorage', {
    getItem: (clave) => almacen.get(clave) ?? null,
    setItem: (clave, valor) => almacen.set(clave, valor),
  })
  poner('document', { documentElement: raiz, querySelector: () => null })
  poner('window', {
    matchMedia: () => media,
    dispatchEvent: (evento) => avisos.push(evento.detail),
    location: { assign: (direccion) => pedidos.push(direccion) },
  })
  return {
    raiz,
    pedidos,
    avisos,
    almacen,
    cambiarSistema(valor) {
      media.matches = valor
      for (const funcion of oyentes) funcion()
    },
  }
}

async function cargar() {
  return import(`./tema.js?${Math.random()}`)
}

afterEach(() => {
  for (const [nombre, descriptor] of originales) {
    if (descriptor) Object.defineProperty(globalThis, nombre, descriptor)
    else delete globalThis[nombre]
  }
})

describe('aplicarTema', () => {
  test('guarda la elección, pinta la página y avisa a los demás', async () => {
    const mundo = armar()
    const { aplicarTema } = await cargar()
    assert.equal(aplicarTema('claro'), 'claro')
    assert.equal(mundo.raiz.dataset.tema, 'claro')
    assert.equal(mundo.almacen.get('sg-tema'), 'claro')
    assert.deepEqual(mundo.avisos, ['claro'])
  })

  test('en la web y en la app 1.8 no le pide nada a Android', async () => {
    for (const agente of ['Mozilla/5.0', 'Mozilla/5.0 SafeGuardApp/8']) {
      const mundo = armar({ agente })
      const { aplicarTema } = await cargar()
      aplicarTema('claro')
      assert.deepEqual(mundo.pedidos, [])
    }
  })

  test('desde la 1.9 la app pinta las barras del celular con el tema nuevo', async () => {
    const mundo = armar({ agente: 'Mozilla/5.0 SafeGuardApp/9' })
    const { aplicarTema } = await cargar()
    aplicarTema('claro')
    assert.equal(mundo.raiz.dataset.tema, 'claro')
    assert.deepEqual(mundo.pedidos, ['safeguard://tema'])
  })
})

describe('seguirSistema', () => {
  test('al abrir no molesta a la app: ella lee el tema cuando termina de cargar', async () => {
    const mundo = armar({ agente: 'Mozilla/5.0 SafeGuardApp/9', guardado: 'sistema' })
    const { seguirSistema } = await cargar()
    seguirSistema()
    assert.deepEqual(mundo.pedidos, [])
  })

  test('si elegiste el tema del celular, cambia cuando cambia el celular', async () => {
    const mundo = armar({ agente: 'Mozilla/5.0 SafeGuardApp/9', guardado: 'sistema' })
    const { seguirSistema } = await cargar()
    seguirSistema()
    mundo.cambiarSistema(false)
    assert.equal(mundo.raiz.dataset.tema, 'claro')
    assert.deepEqual(mundo.pedidos, ['safeguard://tema'])
  })

  test('si elegiste uno fijo, el del celular no lo cambia', async () => {
    const mundo = armar({ guardado: 'claro' })
    const { seguirSistema, aplicarTema } = await cargar()
    seguirSistema()
    aplicarTema('oscuro')
    mundo.cambiarSistema(false)
    assert.equal(mundo.raiz.dataset.tema, 'oscuro')
  })
})
