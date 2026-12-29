import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { crearAvisador, fetchConAviso, limpiarMensaje, MAXIMO_POR_VISITA, navegadorGeneral, rutaGeneral, servicioDe, textoDelError } from './avisoErrores.js'

const BASE = 'https://base.test'

function armar(cambios = {}) {
  const enviados = []
  const avisar = crearAvisador({
    base: BASE,
    clave: 'publica',
    sitio: 'safeguard-ar.vercel.app',
    ruta: () => '/simulacion/ficha-secreta',
    agente: 'Mozilla/5.0 (Linux; Android 14) Chrome/146 SafeGuardApp/10',
    enviar: async (direccion, opciones) => enviados.push([direccion, JSON.parse(opciones.body)]),
    ...cambios,
  })
  return { avisar, enviados }
}

describe('limpiarMensaje', () => {
  test('saca lo que puede ser de la persona', () => {
    const casos = [
      [`SyntaxError: Unexpected token 'h', "hola ana, t"... is not valid JSON`, /ana|hola/],
      ['TypeError: Invalid URL: https://banco.test/entrar?dni=30111222', /banco|30111222/],
      ['Error: no existe ana.prueba@correo.test', /ana|correo\.test/],
      ['Error: ficha 3f2b8c1d-aaaa-bbbb-cccc-1234567890ab', /3f2b8c1d/],
      ['Error: teléfono 1155667788', /1155667788/],
      ['Error: vino "un texto cortado sin cerrar', /cortado/],
      ["Error: vino 'transferí a Juan' en el campo", /Juan/],
      ["Error: vino 'es don't Juan' acá", /Juan/],
      ['Error: abrir banco.test/entrar', /entrar/],
    ]
    for (const [texto, prohibido] of casos) assert.doesNotMatch(limpiarMensaje(texto), prohibido, texto)
  })

  test('deja lo que sirve para arreglarlo', () => {
    assert.equal(limpiarMensaje('TypeError: x.map is not a function'), 'TypeError: x.map is not a function')
    assert.equal(limpiarMensaje('función safelink-faro respondió 502'), 'función safelink-faro respondió 502')
    assert.equal(limpiarMensaje('consulta phishguard_recuperar_acceso_empresa respondió 503'), 'consulta phishguard_recuperar_acceso_empresa respondió 503')
    assert.ok(limpiarMensaje('a '.repeat(900)).length <= 300)
  })
})

test('la ruta nunca lleva fichas ni lo que alguien escribió', () => {
  assert.equal(rutaGeneral('/simulacion/abc123'), '/simulacion')
  assert.equal(rutaGeneral('/c/abc'), '/c')
  assert.equal(rutaGeneral('/panel/tablero?x=1'), '/panel/tablero')
  assert.equal(rutaGeneral('/lo-que-sea/ana'), '/otra')
  assert.equal(rutaGeneral('/'), '/')
})

test('el navegador se dice en general', () => {
  assert.equal(navegadorGeneral('Mozilla/5.0 (Linux; Android 14; SM-A54) Chrome/146 SafeGuardApp/10'), 'App 10 en Android')
  assert.equal(navegadorGeneral('Mozilla/5.0 (Windows NT 10.0) Chrome/146 Safari/537 Edg/146'), 'Edge en Windows')
  assert.equal(navegadorGeneral('Mozilla/5.0 (iPhone; CPU iPhone OS 19 like Mac OS X) Version/19 Safari/604'), 'Safari en iOS')
  assert.equal(navegadorGeneral(''), 'Otro en otro sistema')
})

describe('crearAvisador', () => {
  test('manda el error una sola vez, sin la ficha de la ruta', () => {
    const { avisar, enviados } = armar()
    assert.equal(avisar('pantalla', textoDelError(new TypeError('x is null'))), true)
    assert.equal(avisar('pantalla', 'TypeError: x is null'), false)
    assert.deepEqual(enviados, [
      [`${BASE}/rest/v1/rpc/error_registrar`, { p_tipo: 'pantalla', p_mensaje: 'TypeError: x is null', p_ruta: '/simulacion', p_navegador: 'App 10 en Android' }],
    ])
  })

  test('no pasa el tope por visita', () => {
    const { avisar, enviados } = armar()
    for (const letra of 'abcdefghij') avisar('navegador', `Error: ${letra}`)
    assert.equal(enviados.length, MAXIMO_POR_VISITA)
  })

  test('no avisa cortes de internet, extensiones ni archivos viejos', () => {
    const { avisar, enviados } = armar()
    for (const texto of ['Script error.', 'TypeError: Failed to fetch', 'TypeError: Load failed', 'AbortError: x', 'TypeError: error loading dynamically imported module', 'Error: chrome-extension://abc/x.js'])
      assert.equal(avisar('navegador', texto), false, texto)
    assert.equal(enviados.length, 0)
  })

  test('solo avisa desde el sitio publicado', () => {
    for (const sitio of ['localhost', 'safeguard-git-rama.vercel.app']) assert.equal(armar({ sitio }).avisar('pantalla', 'Error: x'), false)
  })

  test('si el aviso no sale, no rompe nada', async () => {
    const { avisar } = armar({ enviar: () => Promise.reject(new Error('sin red')) })
    assert.equal(avisar('pantalla', 'Error: x'), true)
    await new Promise((listo) => setTimeout(listo, 5))
  })
})

describe('fetchConAviso', () => {
  test('avisa los 5xx sin la consulta y devuelve la respuesta tal cual', async () => {
    const avisos = []
    const pedir = fetchConAviso(async () => new Response('x', { status: 503 }), (...datos) => avisos.push(datos), BASE)
    assert.equal((await pedir(`${BASE}/rest/v1/campanas?correo=eq.ana@x.test`)).status, 503)
    assert.deepEqual(avisos, [['servidor', 'tabla campanas respondió 503']])
  })

  test('un 4xx o un corte no es una falla del servicio', async () => {
    const avisos = []
    const avisar = (...datos) => avisos.push(datos)
    await fetchConAviso(async () => new Response('x', { status: 401 }), avisar, BASE)(`${BASE}/functions/v1/a`)
    await assert.rejects(fetchConAviso(async () => Promise.reject(new TypeError('Failed to fetch')), avisar, BASE)(`${BASE}/functions/v1/a`))
    assert.deepEqual(avisos, [])
  })

  test('nombra cada servicio', () => {
    assert.equal(servicioDe(`${BASE}/functions/v1/safelink-faro`, BASE), 'función safelink-faro')
    assert.equal(servicioDe(`${BASE}/rest/v1/rpc/phishguard_tablero`, BASE), 'consulta phishguard_tablero')
    assert.equal(servicioDe(`${BASE}/auth/v1/token`, BASE), 'ingreso')
    assert.equal(servicioDe('https://otro.test/functions/v1/a', BASE), '')
  })
})
