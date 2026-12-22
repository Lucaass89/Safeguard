import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import http from 'node:http'
import net from 'node:net'
import process from 'node:process'
import { after, before, describe, test } from 'node:test'
import { fichaDe, pasaEnMemoria, revisarPermiso } from '../../../api/_lib/permiso.js'
import { abrirSalida, direccionPublica, puertoPermitido } from '../../../api/_lib/salida.js'
import { direccionPedida, POST } from '../../../api/vista-previa.js'

const FICHA = 'aaa.bbb.ccc'
const CONFIG = { base: 'https://base.example.net', clave: 'publica' }
const contesta = (cuerpo, status = 200) => new Response(JSON.stringify(cuerpo), { status })
const resolver = (...ips) => async () => ips.map((address) => ({ address, family: address.includes(':') ? 6 : 4 }))

function pedirPorLaSalida(puerto, url) {
  return new Promise((listo, fallo) => {
    http
      .get({ host: '127.0.0.1', port: puerto, path: url, headers: { host: new URL(url).host } }, (respuesta) => {
        let cuerpo = ''
        respuesta.on('data', (parte) => (cuerpo += parte))
        respuesta.on('end', () => listo({ estado: respuesta.statusCode, cuerpo }))
      })
      .on('error', fallo)
  })
}

function conectarPorLaSalida(puerto, destino) {
  return new Promise((listo, fallo) => {
    const conexion = net.connect(puerto, '127.0.0.1', () => conexion.write(`CONNECT ${destino} HTTP/1.1\r\nHost: ${destino}\r\n\r\n`))
    conexion.once('data', (parte) => {
      listo(Number(String(parte).split(' ')[1]))
      conexion.destroy()
    })
    conexion.once('error', fallo)
  })
}

describe('la salida a internet de la foto', () => {
  let interno
  let visitas = 0
  before(async () => {
    interno = http.createServer((_, respuesta) => {
      visitas += 1
      respuesta.end('secreto')
    })
    await new Promise((listo) => interno.listen(0, '127.0.0.1', listo))
  })
  after(() => interno.close())

  test('no deja llegar a la red interna', async () => {
    const puerto = interno.address().port
    const salida = await abrirSalida({ resolver: resolver('127.0.0.1') })
    for (const host of ['127.0.0.1', 'localhost', '169.254.169.254', '[::1]', '10.0.0.8', 'parece-publico.example.net']) {
      assert.equal((await pedirPorLaSalida(salida.puerto, `http://${host}:${puerto}/`)).estado, 403, host)
      assert.equal(await conectarPorLaSalida(salida.puerto, `${host}:${puerto}`), 403, host)
    }
    assert.equal(visitas, 0)
    assert.equal(salida.bloqueados.length, 12)
    salida.cerrar()
  })

  test('si un nombre apunta a un sitio público y a uno interno, no se abre', async () => {
    await assert.rejects(direccionPublica('doble.example.net', resolver('93.184.216.34', '192.168.0.1')), { motivo: 'bloqueado' })
    await assert.rejects(direccionPublica('nada.example.net', async () => { throw Object.assign(new Error(), { code: 'ENOTFOUND' }) }), { motivo: 'no_resuelve' })
    await assert.rejects(direccionPublica('nada.example.net', async () => { throw new Error() }), { motivo: 'dns' })
    assert.deepEqual(await direccionPublica('sitio.example.net', resolver('2606:4700::1111', '93.184.216.34')), { address: '93.184.216.34', family: 4 })
  })

  test('deja pasar lo permitido y saca las cabeceras del intermediario', async () => {
    const puerto = interno.address().port
    const salida = await abrirSalida({ permitir: (_, pedido) => pedido === puerto })
    assert.deepEqual(await pedirPorLaSalida(salida.puerto, `http://127.0.0.1:${puerto}/`), { estado: 200, cuerpo: 'secreto' })
    assert.equal(await conectarPorLaSalida(salida.puerto, `127.0.0.1:${puerto}`), 200)
    salida.cerrar()
  })

  test('una respuesta mal armada corta esa conexión y nada más', async () => {
    const raro = net.createServer((socket) => {
      socket.on('error', () => {})
      socket.once('data', () => socket.end('HTTP/1.1 099 Raro\r\nContent-Length: 2\r\n\r\nok'))
    })
    await new Promise((listo) => raro.listen(0, '127.0.0.1', listo))
    const otra = await abrirSalida({ permitir: () => true })
    const pedir = () =>
      new Promise((listo) => {
        const pedido = http.request({ host: '127.0.0.1', port: otra.puerto, path: `http://127.0.0.1:${raro.address().port}/` }, (llegada) => listo(llegada.statusCode))
        pedido.on('error', () => listo('cortada'))
        pedido.end()
      })
    try {
      assert.deepEqual([await pedir(), await pedir()], ['cortada', 'cortada'])
    } finally {
      otra.cerrar()
      raro.close()
    }
  })

  test('los puertos de servicios del sistema quedan afuera', () => {
    for (const puerto of [22, 25, 110, 445, 0, -1, 70000, NaN]) assert.equal(puertoPermitido(puerto), false, `${puerto}`)
    for (const puerto of [80, 443, 8080, 8443]) assert.equal(puertoPermitido(puerto), true, `${puerto}`)
  })
})

describe('quién puede pedir una foto', () => {
  test('solo una cuenta con sesión y dentro del límite', async () => {
    assert.equal(await revisarPermiso(null, CONFIG), 'sesion')
    assert.equal(await revisarPermiso(FICHA, { base: '', clave: '' }), 'sin_configurar')
    assert.equal(await revisarPermiso(FICHA, { ...CONFIG, pedir: async () => contesta('ok') }), null)
    for (const corte of ['limite', 'completo', 'sesion']) assert.equal(await revisarPermiso(FICHA, { ...CONFIG, pedir: async () => contesta(corte) }), corte)
    for (const raro of [true, null, {}, 'otra cosa']) assert.equal(await revisarPermiso(FICHA, { ...CONFIG, pedir: async () => contesta(raro) }), 'permiso')
    assert.equal(await revisarPermiso(FICHA, { ...CONFIG, pedir: async () => contesta({}, 401) }), 'sesion')
    assert.equal(await revisarPermiso(FICHA, { ...CONFIG, pedir: async () => contesta({}, 500) }), 'permiso')
    assert.equal(await revisarPermiso(FICHA, { ...CONFIG, pedir: async () => { throw new Error('caída') } }), 'permiso')
  })

  test('si la base todavía no tiene la función del límite, revisa la sesión y cuenta en memoria', async () => {
    const pedir = async (url) => (url.includes('/rpc/') ? contesta({}, 404) : contesta({ id: 'persona-a' }))
    for (let vez = 0; vez < 20; vez += 1) assert.equal(await revisarPermiso(FICHA, { ...CONFIG, pedir }), null)
    assert.equal(await revisarPermiso(FICHA, { ...CONFIG, pedir }), 'limite')
    const vencida = async (url) => contesta({}, url.includes('/rpc/') ? 404 : 401)
    assert.equal(await revisarPermiso(FICHA, { ...CONFIG, pedir: vencida }), 'sesion')
  })

  test('el límite en memoria se libera a los diez minutos', () => {
    for (let vez = 0; vez < 20; vez += 1) assert.equal(pasaEnMemoria('persona-b', 1000), null)
    assert.equal(pasaEnMemoria('persona-b', 2000), 'limite')
    assert.equal(pasaEnMemoria('persona-b', 1000 + 10 * 60 * 1000), null)
  })

  test('hay un tope por día entre todas las cuentas, y se libera al otro día', () => {
    const DIA = 24 * 60 * 60 * 1000
    const manana = Date.now() + 3 * DIA
    const pedidos = Array.from({ length: 170 }, (_, i) => pasaEnMemoria(`cuenta-${i}`, manana + i))
    assert.equal(pedidos.filter((pedido) => pedido === null).length, 150)
    assert.deepEqual([...new Set(pedidos.slice(150))], ['completo'])
    assert.equal(pasaEnMemoria('cuenta-nueva', manana + DIA + 200), null)
  })

  test('el tope de la función en memoria es el mismo que el de la base', () => {
    const sql = readFileSync(new URL('../../../supabase/migrations/20261221120000_safelink_archivos_y_vista_previa.sql', import.meta.url), 'utf8')
    const codigo = readFileSync(new URL('../../../api/_lib/permiso.js', import.meta.url), 'utf8')
    const [, tanda, segundos] = sql.match(/'vista_previa:' \|\| v_uid, (\d+), (\d+)/)
    const [, total, dia] = sql.match(/'vista_previa_total', (\d+), (\d+)/)
    assert.deepEqual([tanda, segundos, total, dia].map(Number), [20, 600, 150, 86400])
    assert.match(codigo, new RegExp(`TANDA = \\{ veces: ${tanda}, cada: ${segundos / 60} \\* 60 \\* 1000 \\}`))
    assert.match(codigo, new RegExp(`DIA = \\{ veces: ${total}, cada: ${dia / 3600} \\* 60 \\* 60 \\* 1000 \\}`))
  })

  test('la ficha de sesión tiene que venir bien armada', () => {
    const con = (valor) => new Request('http://x/', { headers: valor ? { authorization: valor } : {} })
    assert.equal(fichaDe(con('Bearer aaa.bbb.ccc')), 'aaa.bbb.ccc')
    for (const mala of [null, 'Bearer', 'Bearer aaa', 'Basic aaa.bbb.ccc', 'Bearer aaa.bbb.ccc extra']) assert.equal(fichaDe(con(mala)), null, `${mala}`)
  })
})

describe('qué dirección se puede pedir', () => {
  test('solo páginas web, sin claves ni la parte después del numeral', () => {
    assert.equal(direccionPedida(' https://usuario:clave@sitio.example.net/a?b=1#c ').href, 'https://sitio.example.net/a?b=1')
    for (const mala of ['', null, 5, 'javascript:alert(1)', 'file:///etc/passwd', 'data:text/html,x', 'chrome://version', 'sitio.example.net', 'https://sitio.example.net:22/', `https://sitio.example.net/${'a'.repeat(2100)}`]) {
      assert.equal(direccionPedida(mala), null, `${mala}`.slice(0, 30))
    }
  })

  test('sin sesión contesta 401 y no abre nada', async () => {
    const antes = { url: process.env.VITE_SUPABASE_URL, clave: process.env.VITE_SUPABASE_PUBLISHABLE_KEY }
    process.env.VITE_SUPABASE_URL = CONFIG.base
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY = CONFIG.clave
    const respuesta = await POST(new Request('http://x/api/vista-previa', { method: 'POST', body: '{"url":"https://sitio.example.net/"}' }))
    assert.equal(respuesta.status, 401)
    assert.equal(respuesta.headers.get('cache-control'), 'no-store')
    assert.deepEqual(await respuesta.json(), { fallo: 'sesion' })
    process.env.VITE_SUPABASE_URL = antes.url ?? ''
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY = antes.clave ?? ''
  })
})
