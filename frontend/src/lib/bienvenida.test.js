import assert from 'node:assert/strict'
import { describe, test } from 'node:test'

let vuelta = 0
const abrirApp = () => import(`./bienvenida.js?vuelta=${(vuelta += 1)}`)

describe('cuándo saluda la app', () => {
  test('saluda al abrirla, aunque después cambies de pantalla', async () => {
    const { hayQueSaludar } = await abrirApp()
    assert.equal(hayQueSaludar({ pathname: '/' }), true)
    assert.equal(hayQueSaludar({ pathname: '/safelink' }), true)
  })

  test('si compartiste algo, va directo a la respuesta', async () => {
    for (const lugar of [{ pathname: '/', hash: '#compartido=hola' }, { pathname: '/', search: '?compartido=hola' }]) {
      const { hayQueSaludar } = await abrirApp()
      assert.equal(hayQueSaludar(lugar), false)
      assert.equal(hayQueSaludar({ pathname: '/safelink' }), false)
    }
  })

  test('si tocaste un aviso o volvés a donde estabas, no lo tapa', async () => {
    for (const pathname of ['/phishguard', '/safelink/qr', '/perfil/avisos']) {
      const { hayQueSaludar } = await abrirApp()
      assert.equal(hayQueSaludar({ pathname }), false)
      assert.equal(hayQueSaludar({ pathname: '/' }), false)
    }
  })

  test('si compartís algo con el saludo a la vista, deja ver la respuesta', async () => {
    const { hayQueSaludar, noSaludar } = await abrirApp()
    assert.equal(hayQueSaludar({ pathname: '/' }), true)
    noSaludar()
    assert.equal(hayQueSaludar({ pathname: '/safelink' }), false)
  })
})
