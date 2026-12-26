import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { cerrarSesion, dejarDeAvisar, tomarDestinoAlSalir } from './cerrarSesion.js'

function clienteDePrueba({ falloSalir = null, falloDemas = falloSalir, falloRpc = null, colgado = false } = {}) {
  const pasos = []
  return {
    pasos,
    rpc(nombre, datos) {
      pasos.push([nombre, datos])
      if (colgado) return new Promise(() => {})
      return falloRpc ? Promise.reject(falloRpc) : Promise.resolve({ error: null })
    },
    auth: {
      async signOut(opciones) {
        pasos.push(['salir', opciones])
        const fallo = opciones.scope === 'others' ? falloDemas : falloSalir
        if (fallo instanceof Error) throw fallo
        return { error: fallo }
      },
    },
  }
}

function almacenCon(claves) {
  const datos = new Map(claves.map((clave) => [clave, '1']))
  return { datos, removeItem: (clave) => datos.delete(clave) }
}

describe('cerrarSesion', () => {
  test('sale solo de este aparato', async () => {
    const cliente = clienteDePrueba()
    const { error } = await cerrarSesion(cliente, { usuarioId: 'u1', almacen: null })
    assert.equal(error, null)
    assert.deepEqual(cliente.pasos, [['salir', { scope: 'local' }]])
  })

  test('en la app, el celular deja de recibir los avisos de la cuenta antes de salir', async () => {
    const cliente = clienteDePrueba()
    await cerrarSesion(cliente, { usuarioId: 'u1', token: 'celular', almacen: null })
    assert.deepEqual(cliente.pasos, [
      ['push_borrar', { p_token: 'celular' }],
      ['salir', { scope: 'local' }],
    ])
  })

  test('cerrar en todos lados también apaga los avisos de los demás celulares', async () => {
    const cliente = clienteDePrueba()
    await cerrarSesion(cliente, { usuarioId: 'u1', token: 'celular', enTodos: true, almacen: null })
    assert.deepEqual(cliente.pasos, [
      ['salir', { scope: 'others' }],
      ['push_borrar_otros', { p_token: '' }],
      ['salir', { scope: 'local' }],
    ])
  })

  test('si no se pudo cerrar en los demás, avisa y no sale de este', async () => {
    const fallo = { message: 'sin red' }
    const cliente = clienteDePrueba({ falloDemas: fallo })
    const almacen = almacenCon(['sg-acceso:u1'])
    const { error } = await cerrarSesion(cliente, { usuarioId: 'u1', enTodos: true, destino: '/ingresar?aviso=sesion', almacen })
    assert.equal(error, fallo)
    assert.deepEqual(cliente.pasos, [['salir', { scope: 'others' }]])
    assert.equal(almacen.datos.size, 1)
    assert.equal(tomarDestinoAlSalir(), null)
  })

  test('olvida lo que quedaba guardado de la cuenta', async () => {
    const almacen = almacenCon(['sg-recibido', 'sg-empresa-borrador', 'sg-acceso:u1', 'sg-acceso:u2', 'otra'])
    await cerrarSesion(clienteDePrueba(), { usuarioId: 'u1', almacen })
    assert.deepEqual([...almacen.datos.keys()], ['sg-acceso:u2', 'otra'])
  })

  test('sin conexión con los avisos igual sale', async () => {
    const roto = clienteDePrueba({ falloRpc: new Error('sin red') })
    assert.equal((await cerrarSesion(roto, { token: 'celular', almacen: null })).error, null)
    const colgado = clienteDePrueba({ colgado: true })
    assert.equal((await cerrarSesion(colgado, { token: 'celular', almacen: null, espera: 10 })).error, null)
    assert.equal(colgado.pasos.at(-1)[0], 'salir')
  })

  test('devuelve el error, venga como venga', async () => {
    const fallo = { message: 'sin red' }
    assert.equal((await cerrarSesion(clienteDePrueba({ falloSalir: fallo }), { almacen: null })).error, fallo)
    const error = new Error('se rompió')
    assert.equal((await cerrarSesion(clienteDePrueba({ falloSalir: error }), { almacen: null })).error, error)
  })

  test('el destino al salir se usa una sola vez', async () => {
    await cerrarSesion(clienteDePrueba(), { usuarioId: 'u1', destino: '/', almacen: null })
    assert.equal(tomarDestinoAlSalir(), '/')
    assert.equal(tomarDestinoAlSalir(), null)
    await cerrarSesion(clienteDePrueba(), { usuarioId: 'u1', almacen: null })
    assert.equal(tomarDestinoAlSalir(), null)
  })

  test('un almacenamiento bloqueado no impide salir', async () => {
    const almacen = {
      removeItem() {
        throw new Error('bloqueado')
      },
    }
    assert.equal((await cerrarSesion(clienteDePrueba(), { usuarioId: 'u1', almacen })).error, null)
  })
})

test('dejarDeAvisar sin celular no pide nada', async () => {
  const cliente = clienteDePrueba()
  await dejarDeAvisar(cliente)
  assert.deepEqual(cliente.pasos, [])
})
