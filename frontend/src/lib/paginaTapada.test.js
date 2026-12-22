import assert from 'node:assert/strict'
import { test } from 'node:test'
import { comoAbrio, hayControl } from './paginaTapada.js'

test('reconoce el control por el título que ponen Cloudflare y otros', () => {
  for (const titulo of [
    'Un momento…',
    'Just a moment...',
    'Attention Required! | Cloudflare',
    'DDoS-Guard',
    'Access Denied',
    'Robot Check',
    'Vercel Security Checkpoint',
    'Are you a robot?',
    'Please wait...',
    'Pardon Our Interruption',
    'Verificación de seguridad',
    'Sucuri WebSite Firewall - Access Denied',
  ]) {
    assert.equal(hayControl({ titulo }), true, titulo)
    assert.equal(comoAbrio({ titulo }), 'frenada', titulo)
  }
})

test('un título común no es un control', () => {
  for (const titulo of ['Un momento para vos | Spa', 'Just a moment in time', 'Accesorios para celulares', 'Seguridad e higiene', 'Banco Galicia', '', null]) {
    assert.equal(hayControl({ titulo }), false, String(titulo))
    assert.equal(comoAbrio({ titulo }), null, String(titulo))
  }
})

test('separa el sitio que no deja entrar del que da error', () => {
  assert.deepEqual([401, 403, 429, 451].map((estado) => comoAbrio({ estado })), ['frenada', 'frenada', 'frenada', 'frenada'])
  assert.deepEqual([404, 410, 500, 503].map((estado) => comoAbrio({ estado })), ['caida', 'caida', 'caida', 'caida'])
  assert.deepEqual([200, 204, 302, null, undefined].map((estado) => comoAbrio({ estado })), [null, null, null, null, null])
  assert.equal(comoAbrio({ control: true, estado: 200 }), 'frenada')
})

test('si se vio qué pide, la página se vio', () => {
  assert.equal(comoAbrio({ titulo: 'Security check', formulario_clave: true }), null)
  assert.equal(comoAbrio({ estado: 401, formulario_clave: true }), null)
  assert.equal(comoAbrio({ control: true, pega_orden: true }), null)
})

test('sin datos, o si ni se pudo abrir, no opina', () => {
  assert.equal(comoAbrio(null), null)
  assert.equal(comoAbrio({ fallo: 'tiempo', estado: 403 }), null)
})
