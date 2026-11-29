import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { huellaSha1, LARGO_MINIMO, mensajeLargo, problemaDeClave, RANGO_FILTRADAS, vecesEnRango, vecesFiltrada } from './claveSegura.js'

function servidor(cuerpo, ok = true) {
  const pedidos = []
  const pedir = async (url, opciones) => {
    pedidos.push({ url, opciones })
    return { ok, text: async () => cuerpo }
  }
  return { pedir, pedidos }
}

describe('contraseña segura', () => {
  test('pide al menos 8 caracteres', () => {
    assert.equal(LARGO_MINIMO, 8)
    assert.match(mensajeLargo('1234567'), /al menos 8/)
    assert.equal(mensajeLargo('12345678'), null)
  })

  test('la huella SHA-1 es la conocida', async () => {
    assert.equal(await huellaSha1('password'), '5BAA61E4C9B93F3F0682250B6CF8331B7EE68FD8')
  })

  test('lee las veces del rango', () => {
    assert.equal(vecesEnRango('1E4C9B93F3F0682250B6CF8331B7EE68FD8:3861493\r\nAAA:0', '1e4c9b93f3f0682250b6cf8331b7ee68fd8'), 3861493)
    assert.equal(vecesEnRango('AAA:2', 'BBB'), 0)
  })

  test('solo manda los primeros 5 caracteres de la huella', async () => {
    const { pedir, pedidos } = servidor('1E4C9B93F3F0682250B6CF8331B7EE68FD8:10')
    assert.equal(await vecesFiltrada('password', pedir), 10)
    assert.equal(pedidos[0].url, 'https://api.pwnedpasswords.com/range/5BAA6')
    assert.ok(!pedidos[0].url.slice(RANGO_FILTRADAS.length).includes('password'))
    assert.equal(pedidos[0].opciones.headers['Add-Padding'], 'true')
  })

  test('si el servicio falla no frena a nadie', async () => {
    assert.equal(await vecesFiltrada('loquesea123', servidor('', false).pedir), null)
    assert.equal(await vecesFiltrada('loquesea123', async () => { throw new Error('sin red') }), null)
    assert.equal(await problemaDeClave('loquesea123', async () => { throw new Error('sin red') }), null)
  })

  test('avisa si la contraseña está filtrada', async () => {
    const filtrada = await problemaDeClave('password', servidor('1E4C9B93F3F0682250B6CF8331B7EE68FD8:5').pedir)
    assert.match(filtrada, /filtraciones/)
    assert.equal(await problemaDeClave('clave-unica-de-prueba', servidor('AAA:1').pedir), null)
    assert.match(await problemaDeClave('corta', servidor('').pedir), /al menos 8/)
  })
})
