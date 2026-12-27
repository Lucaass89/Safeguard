import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { describe, test } from 'node:test'
import { armarManifiesto } from '../../eval/armarArchivos.js'
import { leerManifiesto, poderesDe } from './manifiestoApk.js'
import { leerZip, sacarDelZip } from './zip.js'

describe('leerManifiesto', () => {
  test('saca el nombre, la versión y los permisos', () => {
    const leido = leerManifiesto(armarManifiesto({ paquete: 'com.falsa.banco', version: '3.1', permisos: ['android.permission.RECEIVE_SMS'], acciones: ['android.provider.Telephony.SMS_RECEIVED'] }))
    assert.equal(leido.paquete, 'com.falsa.banco')
    assert.equal(leido.version, '3.1')
    assert.deepEqual(leido.permisos, ['android.permission.RECEIVE_SMS'])
    assert.deepEqual(leido.acciones, ['android.provider.Telephony.SMS_RECEIVED'])
  })

  test('lee la app de SafeGuard, que no pide nada peligroso', () => {
    const { archivo } = JSON.parse(readFileSync(new URL('../../public/app/version.json', import.meta.url), 'utf8'))
    const bytes = new Uint8Array(readFileSync(new URL(`../../public/app/${archivo.split('/').pop()}`, import.meta.url)))
    const leido = leerManifiesto(sacarDelZip(bytes, leerZip(bytes).entradas.find((entrada) => entrada.nombre === 'AndroidManifest.xml')))
    assert.equal(leido.paquete, 'com.safeguard.app')
    assert.ok(leido.permisos.includes('android.permission.INTERNET'))
    const poderes = poderesDe(leido).map((poder) => poder.id)
    for (const grave of ['accesibilidad', 'sms', 'administrador', 'encima', 'notificaciones']) assert.ok(!poderes.includes(grave), grave)
  })

  test('una tabla de textos repetida miles de veces no lo deja trabado', () => {
    const en32 = (numero) => [numero & 255, (numero >>> 8) & 255, (numero >>> 16) & 255, (numero >>> 24) & 255]
    const cuantas = 20_000
    const bytes = new Uint8Array(8 + cuantas * 28 + 60_000)
    bytes.set([3, 0, 8, 0])
    for (let i = 0; i < cuantas; i += 1) bytes.set([1, 0, 28, 0, ...en32(28), ...en32(20_000), ...en32(0), ...en32(0x100), ...en32(28), ...en32(0)], 8 + i * 28)
    const inicio = performance.now()
    leerManifiesto(bytes)
    assert.ok(performance.now() - inicio < 2000, `${Math.round(performance.now() - inicio)} ms`)
  })

  test('con basura devuelve null', () => {
    assert.equal(leerManifiesto(new Uint8Array(40)), null)
    assert.equal(leerManifiesto(new Uint8Array()), null)
  })
})

test('poderesDe explica lo que puede hacer la app', () => {
  const troyano = leerManifiesto(armarManifiesto({
    permisos: ['android.permission.READ_SMS', 'android.permission.SYSTEM_ALERT_WINDOW', 'android.permission.REQUEST_INSTALL_PACKAGES'],
    servicios: ['android.permission.BIND_ACCESSIBILITY_SERVICE', 'android.permission.BIND_DEVICE_ADMIN', 'android.permission.BIND_NOTIFICATION_LISTENER_SERVICE'],
  }))
  assert.deepEqual(poderesDe(troyano).map((poder) => poder.id), ['accesibilidad', 'sms', 'encima', 'administrador', 'notificaciones', 'instala'])
  assert.deepEqual(poderesDe(leerManifiesto(armarManifiesto({ permisos: ['android.permission.CAMERA'] }))), [])
  assert.deepEqual(poderesDe(null), [])
})
