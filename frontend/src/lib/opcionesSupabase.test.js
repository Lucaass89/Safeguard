import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { afterEach, beforeEach, describe, test } from 'node:test'
import { createClient } from '@supabase/supabase-js'
import { OPCIONES_SUPABASE } from './opcionesSupabase.js'

const SITIO = 'https://safeguard-ar.vercel.app'
const CLAVE = 'sesion-de-prueba'
const ENLACE_AJENO = `${SITIO}/#access_token=ficha-ajena&refresh_token=refresco-ajeno&expires_in=3600&token_type=bearer`
const NAVEGADOR = ['window', 'document', 'BroadcastChannel']

const enUnaHora = () => Math.round(Date.now() / 1000) + 3600
const sesionDe = (quien) => ({
  access_token: `ficha-${quien}`,
  refresh_token: `refresco-${quien}`,
  token_type: 'bearer',
  expires_in: 3600,
  expires_at: enUnaHora(),
  user: { id: quien },
})

describe('un enlace no puede cambiar con qué cuenta estás', () => {
  let antes
  let pedidos

  beforeEach(() => {
    antes = NAVEGADOR.map((nombre) => [nombre, Object.getOwnPropertyDescriptor(globalThis, nombre)])
    pedidos = []
  })

  afterEach(() => {
    for (const [nombre, valor] of antes) {
      if (valor) Object.defineProperty(globalThis, nombre, valor)
      else delete globalThis[nombre]
    }
  })

  function abrir(direccion, { guardado = {}, opciones = OPCIONES_SUPABASE } = {}) {
    const ubicacion = { href: direccion, hash: new URL(direccion).hash }
    const definir = (nombre, value) => Object.defineProperty(globalThis, nombre, { value, configurable: true, writable: true })
    definir('window', {
      location: ubicacion,
      history: { state: null, replaceState: (_estado, _titulo, nueva) => { ubicacion.href = String(nueva) } },
      addEventListener() {},
      removeEventListener() {},
    })
    definir('document', { visibilityState: 'hidden' })
    definir('BroadcastChannel', undefined)

    const datos = new Map(Object.entries(guardado).map(([clave, valor]) => [clave, JSON.stringify(valor)]))
    const storage = {
      getItem: (clave) => datos.get(clave) ?? null,
      setItem: (clave, valor) => datos.set(clave, valor),
      removeItem: (clave) => datos.delete(clave),
    }
    async function responder(pedido, { body } = {}) {
      const { pathname, searchParams } = new URL(String(pedido))
      pedidos.push([`${pathname}${searchParams.has('grant_type') ? `?${searchParams.get('grant_type')}` : ''}`, body ? JSON.parse(body) : null])
      return Response.json(pathname.endsWith('/user') ? { id: 'ajena' } : sesionDe('google'))
    }
    const cliente = createClient('https://base.test', 'clave-publica', {
      ...opciones,
      auth: { ...opciones.auth, storage, storageKey: CLAVE },
      global: { fetch: responder },
    })
    return { cliente, ubicacion }
  }

  async function quienQuedo(cliente) {
    const { data } = await cliente.auth.getSession()
    return data.session?.user.id ?? null
  }

  test('seguís con tu cuenta aunque el enlace traiga la sesión de otra', async () => {
    const { cliente } = abrir(ENLACE_AJENO, { guardado: { [CLAVE]: sesionDe('vos') } })
    assert.equal(await quienQuedo(cliente), 'vos')
    assert.deepEqual(pedidos, [])
  })

  test('si no habías entrado, seguís sin entrar', async () => {
    const { cliente } = abrir(ENLACE_AJENO)
    assert.equal(await quienQuedo(cliente), null)
    assert.deepEqual(pedidos, [])
  })

  test('sin esta opción, el mismo enlace te pasaba a la otra cuenta', async () => {
    const { cliente } = abrir(ENLACE_AJENO, { guardado: { [CLAVE]: sesionDe('vos') }, opciones: { auth: {} } })
    assert.equal(await quienQuedo(cliente), 'ajena')
  })

  test('al volver de Google entrás con el código y la dirección queda limpia', async () => {
    const { cliente, ubicacion } = abrir(`${SITIO}/ingresar?code=codigo-1`, { guardado: { [`${CLAVE}-code-verifier`]: 'secreto-de-este-navegador' } })
    assert.equal(await quienQuedo(cliente), 'google')
    assert.deepEqual(pedidos, [['/auth/v1/token?pkce', { auth_code: 'codigo-1', code_verifier: 'secreto-de-este-navegador' }]])
    assert.equal(ubicacion.href, `${SITIO}/ingresar`)
  })

  test('un código que no pidió este navegador no hace nada', async () => {
    const { cliente } = abrir(`${SITIO}/ingresar?code=codigo-ajeno`, { guardado: { [CLAVE]: sesionDe('vos') } })
    assert.equal(await quienQuedo(cliente), 'vos')
    assert.deepEqual(pedidos, [])
  })
})

test('el sitio usa estas opciones', () => {
  const fuente = readFileSync(new URL('./supabase.js', import.meta.url), 'utf8')
  assert.match(fuente, /createClient\(url, clavePublica, \{ \.\.\.OPCIONES_SUPABASE, global: \{ fetch: pedirConAviso \} \}\)/)
})
