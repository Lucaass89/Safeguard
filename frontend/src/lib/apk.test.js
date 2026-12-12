import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { APK_POR_DEFECTO, archivoApk } from './apk.js'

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
