import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import { destinoTrasIngreso, rutaEnApp } from './esAppNativa.js'

const antes = { navigator: Object.getOwnPropertyDescriptor(globalThis, 'navigator'), window: Object.getOwnPropertyDescriptor(globalThis, 'window') }

function conAparato(userAgent) {
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { userAgent } })
  Object.defineProperty(globalThis, 'window', { configurable: true, value: { matchMedia: () => ({ matches: false }) } })
}

afterEach(() => {
  for (const [nombre, descriptor] of Object.entries(antes)) {
    if (descriptor) Object.defineProperty(globalThis, nombre, descriptor)
    else delete globalThis[nombre]
  }
})

test('en la app, revisar abre la pantalla de la app', () => {
  conAparato('Mozilla/5.0 (Linux; Android 14) SafeGuardApp/8')
  assert.equal(rutaEnApp('/revisar'), '/safelink/enlaces')
  assert.equal(rutaEnApp('/revisar/qr'), '/safelink/qr')
  assert.equal(destinoTrasIngreso('/revisar'), '/safelink/enlaces')
  assert.equal(destinoTrasIngreso('/revisar?url=https%3A%2F%2Fa.com'), '/safelink/enlaces?url=https%3A%2F%2Fa.com')
})

test('en la web las rutas quedan como están', () => {
  conAparato('Mozilla/5.0 (X11; Linux x86_64) Chrome/140')
  for (const ruta of ['/revisar', '/revisar/qr', '/panel/historial']) {
    assert.equal(rutaEnApp(ruta), ruta)
    assert.equal(destinoTrasIngreso(ruta), ruta)
  }
})
