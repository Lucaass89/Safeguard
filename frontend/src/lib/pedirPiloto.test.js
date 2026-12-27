import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { completarConLaCuenta, pedidoPorMensaje, pedirPiloto } from './pedirPiloto.js'

const PEDIDO = {
  organizacion: 'Colegio Ejemplo',
  tipo: 'educativa',
  personas: '40',
  nombre: 'Ana Prueba',
  correo: 'Ana@Ejemplo.com',
  telefono: '',
  mensaje: '',
}

const conCuerpo = (cuerpo) => ({ data: null, error: { context: { json: async () => cuerpo } } })

describe('pedirPiloto', () => {
  test('manda los datos ya limpios', async () => {
    const mandados = []
    const respuesta = await pedirPiloto(async (datos) => {
      mandados.push(datos)
      return { data: { ok: true }, error: null }
    }, PEDIDO)
    assert.equal(respuesta.estado, 'mandado')
    assert.deepEqual(mandados, [{ ...PEDIDO, personas: 40, correo: 'ana@ejemplo.com', sitio: '' }])
  })

  test('entiende las personas escritas con el punto de los miles', async () => {
    const respuesta = await pedirPiloto(async () => ({ data: { ok: true }, error: null }), { ...PEDIDO, personas: '1.200' })
    assert.equal(respuesta.estado, 'mandado')
    assert.equal(respuesta.datos.personas, 1200)
  })

  test('si falta algo no llama al servidor y dice qué revisar', async () => {
    let llamadas = 0
    const respuesta = await pedirPiloto(async () => {
      llamadas += 1
      return { data: { ok: true } }
    }, { ...PEDIDO, correo: 'ana', personas: '' })
    assert.equal(llamadas, 0)
    assert.equal(respuesta.estado, 'revisar')
    assert.deepEqual(Object.keys(respuesta.errores), ['personas', 'correo'])
  })

  test('muestra lo que marcó el servidor', async () => {
    const respuesta = await pedirPiloto(async () => conCuerpo({ error: 'Revisá los datos del pedido.', errores: { correo: 'No va.' } }), PEDIDO)
    assert.equal(respuesta.estado, 'revisar')
    assert.deepEqual(respuesta.errores, { correo: 'No va.' })
  })

  test('si no salió conserva los datos para mandarlos de otra forma', async () => {
    const casos = [
      async () => conCuerpo({ error: 'No pudimos mandar el pedido.' }),
      async () => ({ data: null, error: { context: {} } }),
      async () => ({ data: null, error: null }),
      async () => {
        throw new Error('sin internet')
      },
    ]
    for (const invocar of casos) {
      const respuesta = await pedirPiloto(invocar, PEDIDO)
      assert.equal(respuesta.estado, 'fallo')
      assert.equal(respuesta.texto, 'No pudimos mandar tu pedido.')
      assert.equal(respuesta.datos.organizacion, 'Colegio Ejemplo')
    }
  })

  test('si es por el límite lo dice', async () => {
    const respuesta = await pedirPiloto(async () => conCuerpo({ error: 'Esperá.', motivo: 'limite' }), PEDIDO)
    assert.equal(respuesta.estado, 'fallo')
    assert.match(respuesta.texto, /varios pedidos/)
  })
})

test('cuando se sabe de quién es la cuenta completa lo que falta, sin tocar lo ya escrito', () => {
  const cuenta = { nombre: 'Ana Prueba', correo: 'ana@ejemplo.com' }
  const escrito = { ...PEDIDO, organizacion: 'Colegio Ejemplo', nombre: '', correo: '' }
  assert.deepEqual(completarConLaCuenta(escrito, cuenta), { ...escrito, ...cuenta })
  assert.equal(completarConLaCuenta({ ...escrito, correo: 'otra@ejemplo.com' }, cuenta).correo, 'otra@ejemplo.com')
})

test('el mensaje para WhatsApp o correo lleva los mismos datos', () => {
  const texto = pedidoPorMensaje({ ...PEDIDO, personas: 40, correo: 'ana@ejemplo.com' })
  assert.match(texto, /^Hola, quiero pedir un piloto de PhishGuard\.\n\nOrganización: Colegio Ejemplo\n/)
  assert.match(texto, /Personas: 40/)
  assert.match(texto, /Correo: ana@ejemplo\.com$/)
})
