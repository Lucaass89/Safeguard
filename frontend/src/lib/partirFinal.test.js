import assert from 'node:assert/strict'
import test from 'node:test'
import { partirFinal } from './partirFinal.js'

test('separa las últimas letras, que van pegadas al número de la marca', () => {
  assert.deepEqual(partirFinal('tu paquete está retenido'), ['tu paquete está rete', 'nido'])
  assert.deepEqual(partirFinal('vuelve al remitente.'), ['vuelve al remite', 'nte.'])
  assert.deepEqual(partirFinal('antes de hoy'), ['antes de ', 'hoy'])
})

test('de una dirección larga pega solo el final, así el resto se puede partir', () => {
  const [inicio, final] = partirFinal('https://correoargentino-aduana.com/pago?sesion=a1b2c3d4e5f6a7b8c9d0')
  assert.equal(final, 'c9d0')
  assert.equal(inicio + final, 'https://correoargentino-aduana.com/pago?sesion=a1b2c3d4e5f6a7b8c9d0')
})

test('el final de un sitio queda entero', () => {
  assert.deepEqual(partirFinal('mercadolibre.com.ar'), ['mercadolibre', '.com.ar'])
  assert.deepEqual(partirFinal('www.bna.com.ar'), ['www.bna', '.com.ar'])
  assert.deepEqual(partirFinal('correo-envios-ar.top'), ['correo-envios-ar', '.top'])
  assert.deepEqual(partirFinal('correo-envios-ar.top/pago'), ['correo-envios-ar.top/', 'pago'])
})

test('no parte un emoji ni pierde los espacios del final', () => {
  assert.deepEqual(partirFinal('ganaste 🎁🎁🎁🎁🎁'), ['ganaste 🎁', '🎁🎁🎁🎁'])
  assert.deepEqual(partirFinal('tu clave '), ['tu c', 'lave '])
})

test('con un texto corto o vacío no falla', () => {
  assert.deepEqual(partirFinal('ya'), ['', 'ya'])
  assert.deepEqual(partirFinal(''), ['', ''])
  assert.deepEqual(partirFinal(undefined), ['', ''])
})
