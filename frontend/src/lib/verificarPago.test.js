import assert from 'node:assert/strict'
import { test } from 'node:test'
import { olvidarAcceso, verificarPagoPhishguard } from './verificarPago.js'

function cliente(respuesta) {
  const llamadas = []
  return {
    llamadas,
    functions: {
      invoke: async (nombre, opciones) => {
        llamadas.push({ nombre, opciones })
        if (respuesta instanceof Error) throw respuesta
        return respuesta
      },
    },
  }
}

test('pide la verificación a la función de cobro con la cantidad recordada', async () => {
  const falso = cliente({ data: { estado: 'aprobado' }, error: null })
  assert.equal(await verificarPagoPhishguard(falso, 'ana', 25), true)
  assert.deepEqual(falso.llamadas, [
    { nombre: 'phishguard-mercadopago', opciones: { body: { accion: 'verificar', personas: 25 } } },
  ])
})

test('sin pago, con error o sin cuenta no desbloquea', async () => {
  assert.equal(await verificarPagoPhishguard(cliente({ data: { estado: 'sin_pago' }, error: null }), 'ana'), false)
  assert.equal(await verificarPagoPhishguard(cliente({ data: null, error: new Error('x') }), 'ana'), false)
  assert.equal(await verificarPagoPhishguard(cliente(new Error('red')), 'ana'), false)
  const falso = cliente({ data: { estado: 'aprobado' }, error: null })
  assert.equal(await verificarPagoPhishguard(falso, ''), false)
  assert.equal(falso.llamadas.length, 0)
})

test('olvida el acceso guardado de esa cuenta', () => {
  const datos = new Map([['sg-acceso:ana', '0'], ['sg-acceso:beto', '1']])
  olvidarAcceso('ana', { removeItem: (k) => datos.delete(k) })
  assert.equal(datos.has('sg-acceso:ana'), false)
  assert.equal(datos.get('sg-acceso:beto'), '1')
})
