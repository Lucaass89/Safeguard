import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { CLAVE_DISPOSITIVO, FUNCION_INGRESO, avisarIngreso, dispositivoValido, idDispositivo } from './avisoIngreso.js'

function almacen(inicial = {}) {
  const datos = new Map(Object.entries(inicial))
  return {
    getItem: (clave) => (datos.has(clave) ? datos.get(clave) : null),
    setItem: (clave, valor) => datos.set(clave, String(valor)),
    datos,
  }
}

function cliente(respuesta = { data: { aviso: 'nada' }, error: null }) {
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

const ID = '3f1c2a9e-6b1d-4c3a-9f2e-0a1b2c3d4e5f'

describe('dispositivoValido', () => {
  test('acepta un identificador aleatorio y rechaza lo raro', () => {
    assert.equal(dispositivoValido(ID), true)
    assert.equal(dispositivoValido('corto'), false)
    assert.equal(dispositivoValido('<script>alert(1)</script>xxxxxxxx'), false)
    assert.equal(dispositivoValido(null), false)
  })
})

describe('idDispositivo', () => {
  test('crea uno la primera vez y después devuelve el mismo', () => {
    const lugar = almacen()
    assert.equal(idDispositivo(lugar, () => ID), ID)
    assert.equal(lugar.datos.get(CLAVE_DISPOSITIVO), ID)
    assert.equal(idDispositivo(lugar, () => 'otro-id-que-no-se-usa-nunca'), ID)
  })

  test('reemplaza uno guardado que no es válido', () => {
    const lugar = almacen({ [CLAVE_DISPOSITIVO]: 'x' })
    assert.equal(idDispositivo(lugar, () => ID), ID)
  })

  test('sin almacenamiento no falla', () => {
    const roto = { getItem: () => { throw new Error('bloqueado') }, setItem: () => {} }
    assert.equal(idDispositivo(roto, () => ID), null)
  })
})

describe('avisarIngreso', () => {
  test('manda el dispositivo a la función una vez por sesión', async () => {
    const c = cliente({ data: { aviso: 'enviado' }, error: null })
    const local = almacen({ [CLAVE_DISPOSITIVO]: ID })
    const sesion = almacen()
    assert.equal(await avisarIngreso(c, 'u1', { local, sesion }), 'enviado')
    assert.equal(await avisarIngreso(c, 'u1', { local, sesion }), null)
    assert.equal(c.llamadas.length, 1)
    assert.equal(c.llamadas[0].nombre, FUNCION_INGRESO)
    assert.deepEqual(c.llamadas[0].opciones, { body: { dispositivo: ID } })
  })

  test('sin cliente o sin usuario no llama', async () => {
    const c = cliente()
    assert.equal(await avisarIngreso(null, 'u1', { local: almacen(), sesion: almacen() }), null)
    assert.equal(await avisarIngreso(c, null, { local: almacen(), sesion: almacen() }), null)
    assert.equal(c.llamadas.length, 0)
  })

  test('si la función falla no rompe nada', async () => {
    const local = almacen({ [CLAVE_DISPOSITIVO]: ID })
    assert.equal(await avisarIngreso(cliente(new Error('red')), 'u1', { local, sesion: almacen() }), null)
    assert.equal(await avisarIngreso(cliente({ data: null, error: new Error('500') }), 'u2', { local, sesion: almacen() }), null)
  })
})
