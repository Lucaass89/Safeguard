import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { leerTextoDeDocumento } from './lecturaDocumento.js'

const ids = (texto, opciones) => leerTextoDeDocumento(texto, opciones).engano.senales.map((senal) => senal.id)

describe('leerTextoDeDocumento', () => {
  test('una factura que pide pagar no es una estafa por eso', () => {
    const texto = 'Factura B. Vence hoy. Transferí el total de $ 85.000 al alias ana.prueba.pagos. Si no pagás antes del 10 se corta el servicio.'
    assert.deepEqual(ids(texto), [])
  })

  test('el mismo texto con un enlace ajeno sí cuenta', () => {
    const texto = 'Tu cuenta será suspendida hoy. Ingresá tus datos para evitarlo: https://cuentas-verificar.example.net/datos'
    assert.ok(ids(texto).length > 0)
  })

  test('pedir la clave o el código cuenta siempre', () => {
    const leido = leerTextoDeDocumento('Para desbloquear su cuenta responda con su clave de homebanking y el código que le llegó por SMS.')
    assert.ok(leido.engano.pide.length > 0)
    assert.equal(leido.engano.evidencias.length > 0, true)
  })

  test('en un documento largo solo pesa lo grave', () => {
    const relleno = 'El presente informe describe la metodología utilizada en el trabajo de campo. '.repeat(50)
    assert.deepEqual(ids(`${relleno} Ingresá tus datos en el formulario. https://cuentas-verificar.example.net/datos`), [])
  })

  test('los nombres de archivos y programas no se toman como enlaces', () => {
    assert.deepEqual(leerTextoDeDocumento('Ver MainActivity.java, rdap.org y safelink.zip').enlaces, [])
    assert.equal(leerTextoDeDocumento('Ver https://example.net/a').enlaces.length, 1)
  })

  test('el teléfono de otro país en un documento no dice nada de quién lo manda', () => {
    assert.deepEqual(ids('Contacto: Ana, +34 612 345 678. Vino a la reunión del martes con las muestras.'), [])
  })

  test('las direcciones de la red de quien lo hizo no cuentan', () => {
    const leido = leerTextoDeDocumento('Ver https://example.net/a', { direcciones: ['http://localhost:8080/a', 'http://servidor/planilla', 'https://example.net/b'] })
    assert.deepEqual(leido.enlaces.map((enlace) => enlace.host), ['example.net', 'example.net'])
  })

  test('vacío o nulo no falla', () => {
    assert.deepEqual(ids(''), [])
    assert.deepEqual(ids(null), [])
  })
})
