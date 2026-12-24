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

const NADA = { aprobado: false, nuevo: false, planHasta: null }

test('pide la verificación a la función de cobro con la cantidad recordada', async () => {
  const falso = cliente({ data: { estado: 'aprobado', nuevo: true, plan_hasta: '2027-02-23T02:59:59Z' }, error: null })
  assert.deepEqual(await verificarPagoPhishguard(falso, 'ana', 25), {
    aprobado: true,
    nuevo: true,
    planHasta: '2027-02-23T02:59:59Z',
  })
  assert.deepEqual(falso.llamadas, [
    { nombre: 'phishguard-mercadopago', opciones: { body: { accion: 'verificar', personas: 25 } } },
  ])
})

test('un pago que ya estaba acreditado no se toma como nuevo', async () => {
  const visto = await verificarPagoPhishguard(cliente({ data: { estado: 'aprobado', nuevo: false, plan_hasta: null }, error: null }), 'ana')
  assert.deepEqual(visto, { aprobado: true, nuevo: false, planHasta: null })
  const anterior = await verificarPagoPhishguard(cliente({ data: { estado: 'aprobado' }, error: null }), 'ana')
  assert.equal(anterior.nuevo, false)
})

test('sin pago, con error o sin cuenta no desbloquea', async () => {
  assert.deepEqual(await verificarPagoPhishguard(cliente({ data: { estado: 'sin_pago' }, error: null }), 'ana'), NADA)
  assert.deepEqual(await verificarPagoPhishguard(cliente({ data: null, error: new Error('x') }), 'ana'), NADA)
  assert.deepEqual(await verificarPagoPhishguard(cliente(new Error('red')), 'ana'), NADA)
  const falso = cliente({ data: { estado: 'aprobado', nuevo: true }, error: null })
  assert.deepEqual(await verificarPagoPhishguard(falso, ''), NADA)
  assert.equal(falso.llamadas.length, 0)
})

test('olvida el acceso guardado de esa cuenta', () => {
  const datos = new Map([['sg-acceso:ana', '0'], ['sg-acceso:beto', '1']])
  olvidarAcceso('ana', { removeItem: (k) => datos.delete(k) })
  assert.equal(datos.has('sg-acceso:ana'), false)
  assert.equal(datos.get('sg-acceso:beto'), '1')
})
