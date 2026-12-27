import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { describe, test } from 'node:test'
import { prepararServicioWeb, SERVICIO } from './servicioWeb.js'

function navegadorDePrueba(cuantos = 0) {
  const hechos = []
  const registrados = Array.from({ length: cuantos }, (_, i) => ({
    unregister: async () => hechos.push(`quita ${i}`),
  }))
  return {
    hechos,
    serviceWorker: {
      register: async (archivo) => hechos.push(`registra ${archivo}`),
      getRegistrations: async () => registrados,
    },
  }
}

describe('el servicio web', () => {
  test('en el navegador queda registrado, como siempre', async () => {
    const navegador = navegadorDePrueba()
    await prepararServicioWeb({ navegador, enApp: false })
    assert.deepEqual(navegador.hechos, ['registra /sw.js'])
  })

  test('en la app no se registra: sin conexión, Android no se enteraría de la falla y quedaría en el logo', async () => {
    const navegador = navegadorDePrueba()
    await prepararServicioWeb({ navegador, enApp: true })
    assert.deepEqual(navegador.hechos, [])
  })

  test('y si una versión anterior lo dejó registrado, lo saca', async () => {
    const navegador = navegadorDePrueba(2)
    await prepararServicioWeb({ navegador, enApp: true })
    assert.deepEqual(navegador.hechos, ['quita 0', 'quita 1'])
  })

  test('deja pasar los pedidos: si los contestara, sin conexión el navegador diría que el sitio se mudó', () => {
    const codigo = readFileSync(new URL(`../../public${SERVICIO}`, import.meta.url), 'utf8')
    assert.match(codigo, /addEventListener\('fetch'/)
    assert.doesNotMatch(codigo, /respondWith/)
  })

  test('un navegador que no lo tiene o no lo deja usar no rompe nada', async () => {
    const bloqueado = Object.defineProperty({}, 'serviceWorker', {
      get() {
        throw new Error('SecurityError')
      },
    })
    const falla = { serviceWorker: { register: () => Promise.reject(new Error('no')), getRegistrations: () => Promise.reject(new Error('no')) } }
    for (const navegador of [{}, bloqueado, falla]) {
      for (const enApp of [true, false]) await assert.doesNotReject(prepararServicioWeb({ navegador, enApp }))
    }
  })
})
