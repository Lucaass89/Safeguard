import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { vueltaDelPago } from './vueltaDelPago.js'

const AHORA = Date.parse('2027-01-10T15:00:00Z')
const HASTA = '2027-02-23T02:59:59Z'
const ver = (respuesta, conPago = false) => vueltaDelPago(respuesta, { conPago, ahora: AHORA })

describe('la vuelta de Mercado Pago', () => {
  test('con un pago aprobado dice hasta cuándo queda activo', () => {
    const vista = ver({ estado: 'aprobado', nuevo: true, plan_hasta: HASTA })
    assert.equal(vista.tono, 'bien')
    assert.equal(vista.texto, 'PhishGuard queda activo hasta el 22 de febrero de 2027. No se renueva solo.')
    assert.deepEqual(vista.acciones, ['entrar'])
    assert.equal(ver({ estado: 'aprobado', nuevo: true, plan_hasta: null }).texto, 'PhishGuard está activo.')
  })

  test('volver a abrir la vuelta de un pago ya acreditado no asusta', () => {
    assert.equal(ver({ estado: 'aprobado', nuevo: false, plan_hasta: HASTA }, true).titulo, 'El pago quedó aprobado')
  })

  test('quien vuelve sin pagar no ve que su pago se aprobó por uno anterior', () => {
    const vista = ver({ estado: 'aprobado', nuevo: false, plan_hasta: HASTA })
    assert.equal(vista.titulo, 'No vemos un pago nuevo')
    assert.match(vista.texto, /^Tu plan está activo hasta el 22 de febrero de 2027\. Si acabás de pagar/)
    const terminado = ver({ estado: 'aprobado', nuevo: false, plan_hasta: '2027-01-05T02:59:59Z' })
    assert.match(terminado.texto, /^Tu plan terminó el 4 de enero de 2027\./)
    assert.match(ver({ estado: 'aprobado', nuevo: false, plan_hasta: null }).texto, /^Si acabás de pagar/)
  })

  test('mientras se procesa o si no hubo respuesta pide no pagar dos veces', () => {
    assert.match(ver({ estado: 'pendiente' }).texto, /No hace falta que pagues otra vez/)
    const fallo = ver({ error: 'No pude confirmar el pago en Mercado Pago.' })
    assert.match(fallo.texto, /^No pude confirmar el pago en Mercado Pago\. No vuelvas a pagar/)
    assert.match(ver(null).texto, /^Mercado Pago no respondió\./)
  })

  test('un pago rechazado o que no existe ofrece pagar de nuevo', () => {
    for (const estado of ['rechazado', 'sin_pago']) {
      const vista = ver({ estado })
      assert.equal(vista.tono, 'mal')
      assert.ok(vista.acciones.includes('pagar'))
    }
  })

  test('siempre hay algo para hacer', () => {
    for (const estado of ['aprobado', 'pendiente', 'rechazado', 'sin_pago', 'otro']) {
      const vista = ver({ estado })
      assert.ok(vista.titulo && vista.texto && vista.acciones.length > 0, estado)
      for (const accion of vista.acciones) assert.ok(['entrar', 'probar', 'pagar', 'escribir'].includes(accion))
    }
  })
})
