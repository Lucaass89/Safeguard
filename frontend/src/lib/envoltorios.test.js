import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { sacarEnvoltorio } from './envoltorios.js'

describe('sacarEnvoltorio', () => {
  const CASOS = [
    ['los enlaces protegidos de Outlook', 'https://nam02.safelinks.protection.outlook.com/?url=https%3A%2F%2Fpagos.top%2Fa&data=05%7C01', 'https://pagos.top/a'],
    ['el aviso de salida de Google', 'https://www.google.com/url?q=https://pagos.top/a&sa=D', 'https://pagos.top/a'],
    ['el de Google Argentina', 'https://www.google.com.ar/url?url=https://pagos.top/a', 'https://pagos.top/a'],
    ['el de Facebook', 'https://l.facebook.com/l.php?u=https%3A%2F%2Fpagos.top%2Fa%3Ffbclid%3D1&h=AT0', 'https://pagos.top/a?fbclid=1'],
    ['el de YouTube', 'https://www.youtube.com/redirect?event=video&q=https%3A%2F%2Fpagos.top%2F', 'https://pagos.top/'],
    ['Proofpoint versión 2', 'https://urldefense.proofpoint.com/v2/url?u=https-3A__www.pagos.top_a-2Db&d=Dw', 'https://www.pagos.top/a-b'],
    ['Proofpoint versión 3', 'https://urldefense.com/v3/__https://pagos.top/a__;!!abc$', 'https://pagos.top/a'],
    ['uno adentro de otro', 'https://www.google.com/url?q=https%3A%2F%2Fl.facebook.com%2Fl.php%3Fu%3Dhttps%253A%252F%252Fpagos.top%252F', 'https://pagos.top/'],
  ]
  for (const [nombre, entrada, salida] of CASOS) {
    test(`abre ${nombre}`, () => assert.equal(sacarEnvoltorio(entrada), salida))
  }

  test('deja igual lo que no es un envoltorio', () => {
    for (const direccion of ['https://www.google.com/search?q=https://pagos.top', 'https://pagos.top/?url=https://otra.com', 'pagos.top/a', 'no es un enlace', '']) {
      assert.equal(sacarEnvoltorio(direccion), direccion)
    }
  })

  test('no devuelve código como si fuera un sitio', () => {
    assert.equal(sacarEnvoltorio('https://www.google.com/url?q=javascript:alert(1)'), 'https://www.google.com/url?q=javascript:alert(1)')
  })
})
