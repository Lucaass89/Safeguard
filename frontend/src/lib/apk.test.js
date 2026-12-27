import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { APK_POR_DEFECTO, archivoApk, esAndroid, sistemaDelCelular } from './apk.js'

describe('sistema del celular', () => {
  test('reconoce Android para ofrecer la app', () => {
    assert.equal(sistemaDelCelular('Mozilla/5.0 (Linux; Android 14; SM-A146M) Chrome/131'), 'android')
  })

  test('reconoce iPhone y iPad', () => {
    assert.equal(sistemaDelCelular('Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X)'), 'ios')
    assert.equal(sistemaDelCelular('Mozilla/5.0 (Macintosh)', 'MacIntel', 5), 'ios')
  })

  test('el resto no es un celular conocido', () => {
    assert.equal(sistemaDelCelular('Mozilla/5.0 (Windows NT 10.0)', 'Win32', 0), 'otro')
    assert.equal(sistemaDelCelular(), 'otro')
  })

  test('la app se ofrece solo donde se puede instalar', () => {
    assert.equal(esAndroid({ userAgent: 'Mozilla/5.0 (Linux; Android 14; SM-A146M) Chrome/131', platform: 'Linux armv81', maxTouchPoints: 5 }), true)
    assert.equal(esAndroid({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X)', platform: 'iPhone', maxTouchPoints: 5 }), false)
    assert.equal(esAndroid({ userAgent: 'Mozilla/5.0 (Windows NT 10.0)', platform: 'Win32', maxTouchPoints: 0 }), false)
  })
})

describe('archivo de la app', () => {
  test('usa el que dice version.json', () => {
    assert.equal(archivoApk({ archivo: '/app/safeguard-1.8.apk' }), '/app/safeguard-1.8.apk')
  })

  test('sin datos usa el de siempre', () => {
    assert.equal(archivoApk(null), APK_POR_DEFECTO)
    assert.equal(archivoApk({}), APK_POR_DEFECTO)
  })

  test('no acepta direcciones de afuera ni rutas raras', () => {
    assert.equal(archivoApk({ archivo: 'https://otro.com/app.apk' }), APK_POR_DEFECTO)
    assert.equal(archivoApk({ archivo: '/app/../secreto.apk' }), APK_POR_DEFECTO)
    assert.equal(archivoApk({ archivo: '/app/safeguard.zip' }), APK_POR_DEFECTO)
  })
})
