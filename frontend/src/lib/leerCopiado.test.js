import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { avisoDeCopiado, devolverPreferencia, leerCopiado, pidiendoCopiado, PREFERENCIA_COPIADO } from './leerCopiado.js'

function almacenDePrueba(inicial = {}) {
  const datos = new Map(Object.entries(inicial))
  return {
    datos,
    getItem: (clave) => datos.get(clave) ?? null,
    setItem: (clave, valor) => datos.set(clave, String(valor)),
    removeItem: (clave) => datos.delete(clave),
  }
}

function ventanaDePrueba({ responde = () => {}, guardado = {} } = {}) {
  const ventana = new EventTarget()
  const pedidos = []
  const esperas = []
  let reloj = null
  Object.assign(ventana, {
    pedidos,
    esperas,
    localStorage: almacenDePrueba(guardado),
    setTimeout: (tarea, espera) => {
      reloj = tarea
      esperas.push(espera)
      return 1
    },
    clearTimeout: () => {
      reloj = null
    },
    vencer: () => reloj?.(),
    location: {
      assign: (direccion) => {
        pedidos.push(direccion)
        queueMicrotask(() => responde(ventana, direccion))
      },
    },
  })
  return ventana
}

const avisar = (nombre, texto) => (ventana) => ventana.dispatchEvent(Object.assign(new Event(nombre), { detail: texto }))
const permite = (texto) => ({ readText: async () => texto })
const niega = { readText: async () => Promise.reject(new Error('NotAllowedError')) }

describe('leer lo copiado', () => {
  test('en la web usa el navegador', async () => {
    const ventana = ventanaDePrueba()
    assert.deepEqual(await leerCopiado({ version: 0, ventana, portapapeles: permite('hola') }), { texto: 'hola', leido: true })
    assert.deepEqual(await leerCopiado({ version: 0, ventana, portapapeles: permite('') }), { texto: '', leido: true })
    assert.deepEqual(ventana.pedidos, [])
  })

  test('si el navegador no deja o no existe, lo dice en vez de fallar', async () => {
    const ventana = ventanaDePrueba()
    assert.deepEqual(await leerCopiado({ version: 0, ventana, portapapeles: niega }), { texto: '', leido: false })
    assert.deepEqual(await leerCopiado({ version: 0, ventana, portapapeles: undefined }), { texto: '', leido: false })
  })

  test('en la app instalada se lo pide a Android y deja la preferencia como estaba', async () => {
    for (const [guardado, final] of [[{}, null], [{ [PREFERENCIA_COPIADO]: 'no' }, 'no'], [{ [PREFERENCIA_COPIADO]: 'si' }, 'si']]) {
      const mientras = []
      const ventana = ventanaDePrueba({
        guardado,
        responde: (propia) => {
          mientras.push(propia.localStorage.getItem(PREFERENCIA_COPIADO), pidiendoCopiado())
          avisar('sg-portapapeles', 'Mirá https://ejemplo.com')(propia)
        },
      })
      assert.deepEqual(await leerCopiado({ version: 8, ventana, portapapeles: niega }), { texto: 'Mirá https://ejemplo.com', leido: true })
      assert.deepEqual(ventana.pedidos, ['safeguard://portapapeles'])
      assert.deepEqual(mientras, ['si', true])
      assert.equal(pidiendoCopiado(), false)
      assert.equal(ventana.localStorage.getItem(PREFERENCIA_COPIADO), final)
      assert.equal(ventana.localStorage.datos.has('sg-portapapeles-previa'), false)
    }
  })

  test('si Android no contesta, no se queda esperando ni cambia la preferencia', async () => {
    const ventana = ventanaDePrueba({ responde: (propia) => propia.vencer() })
    assert.deepEqual(await leerCopiado({ version: 8, ventana, portapapeles: niega }), { texto: '', leido: false })
    assert.equal(ventana.localStorage.getItem(PREFERENCIA_COPIADO), null)
  })

  test('la app nueva lee cualquier texto sin tocar la preferencia', async () => {
    const ventana = ventanaDePrueba({ responde: avisar('sg-pegado', 'Hola, soy yo, cambié de número') })
    assert.deepEqual(await leerCopiado({ version: 9, ventana, portapapeles: niega }), { texto: 'Hola, soy yo, cambié de número', leido: true })
    assert.deepEqual(ventana.pedidos, ['safeguard://pegar'])
    const vacia = ventanaDePrueba({ responde: avisar('sg-pegado', '') })
    assert.deepEqual(await leerCopiado({ version: 9, ventana: vacia, portapapeles: niega }), { texto: '', leido: true })
  })

  test('a la app nueva, que siempre contesta, la espera más que a las anteriores', async () => {
    const nueva = ventanaDePrueba({ responde: (propia) => propia.vencer() })
    assert.deepEqual(await leerCopiado({ version: 9, ventana: nueva, portapapeles: niega }), { texto: '', leido: false })
    const anterior = ventanaDePrueba({ responde: (propia) => propia.vencer() })
    await leerCopiado({ version: 8, ventana: anterior, portapapeles: niega })
    assert.ok(nueva.esperas[0] >= 3000)
    assert.ok(anterior.esperas[0] <= 1000)
  })

  test('dos toques seguidos hacen un solo pedido', async () => {
    const ventana = ventanaDePrueba({ responde: avisar('sg-pegado', 'uno') })
    const opciones = { version: 9, ventana, portapapeles: niega }
    assert.deepEqual(await Promise.all([leerCopiado(opciones), leerCopiado(opciones)]), [{ texto: 'uno', leido: true }, { texto: 'uno', leido: true }])
    assert.equal(ventana.pedidos.length, 1)
  })

  test('si la app se cerró en el medio, al volver recupera la preferencia', () => {
    const almacen = almacenDePrueba({ [PREFERENCIA_COPIADO]: 'si', 'sg-portapapeles-previa': '' })
    devolverPreferencia({ localStorage: almacen })
    assert.equal(almacen.getItem(PREFERENCIA_COPIADO), null)
    const intacto = almacenDePrueba({ [PREFERENCIA_COPIADO]: 'si' })
    devolverPreferencia({ localStorage: intacto })
    assert.equal(intacto.getItem(PREFERENCIA_COPIADO), 'si')
  })

  test('sin almacenamiento no falla', async () => {
    const ventana = ventanaDePrueba()
    Object.defineProperty(ventana, 'localStorage', {
      get() {
        throw new Error('SecurityError')
      },
    })
    devolverPreferencia(ventana)
    assert.deepEqual(await leerCopiado({ version: 8, ventana, portapapeles: niega }), { texto: '', leido: false })
    assert.equal(pidiendoCopiado(), false)
  })

  test('explica cómo seguir en cada caso', () => {
    assert.match(avisoDeCopiado({ leido: true, tactil: true }), /nada copiado/)
    assert.match(avisoDeCopiado({ leido: false, tactil: true }), /Mantené apretado/)
    assert.match(avisoDeCopiado({ leido: false, tactil: false }), /Ctrl \+ V/)
  })
})
