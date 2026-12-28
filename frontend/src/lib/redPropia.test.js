import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { amenazaCreible, analizar, combinarConEnriquecimiento, queHacer } from './analisis.js'
import { analizarCorreo } from './analisisCorreo.js'
import { analizarWhatsapp } from './analisisWhatsapp.js'
import { consejoDe, fraseSegunPedido } from './consejos.js'
import { estadoDe, marcaDeEnlace, urlParaAbrir, ventanaDe } from './extension.js'
import { contextoDe, respuestaLocal } from './faro.js'
import { leerTextoDeDocumento } from './lecturaDocumento.js'
import { leerQr } from './qrContenido.js'
import { CONSEJO_EN_TU_RED, esDeTuRed } from './redPropia.js'
import { avisoDelResultado } from './safelinkApp.js'

const PROPIAS = [
  'http://192.168.0.1',
  'http://192.168.1.1/login.html',
  '192.168.0.1',
  'https://192.168.1.254:8443/',
  'http://10.0.0.138/',
  'http://172.16.0.1/index.html#login',
  'http://172.31.255.1/',
  'http://169.254.1.1/',
  'http://127.0.0.1:8080/inicio',
  'http://localhost:3000/panel',
  'http://router.local/',
  'http://nas.lan:5000/',
  'http://[::1]:3000/',
  'http://[fe80::1]/',
  'http://[fd12:3456::1]/',
]

const DE_INTERNET = ['http://181.45.12.9/', 'http://172.32.0.1/', 'http://11.0.0.1/', 'http://192.169.0.1/', 'http://100.64.0.1/', 'http://[2001:4860:4860::8888]/', 'http://192.168.0.1.sitio-raro.com/', 'http://localhost.sitio-raro.com/']

describe('una dirección de tu propia red', () => {
  for (const direccion of PROPIAS) {
    test(`${direccion} da gris y dice qué es`, () => {
      const leida = analizar(direccion)
      assert.equal(leida.nivel, 'gris')
      assert.equal(leida.puntuacion, 0)
      assert.equal(leida.deTuRed, true)
      assert.match(leida.motivos[0], /de tu propia red .*, no a un sitio de internet\.$/)
      assert.equal(leida.motivos.length, 1)
    })
  }

  for (const direccion of DE_INTERNET) {
    test(`${direccion} se mira como cualquier otra`, () => {
      assert.equal(esDeTuRed(new URL(direccion).hostname), false)
      const leida = analizar(direccion)
      assert.equal(leida.deTuRed, undefined)
      assert.notEqual(leida.nivel, 'verde')
    })
  }

  test('si trae una orden para el router, un usuario o un programa sigue en rojo', () => {
    for (const direccion of [
      'http://192.168.0.1/cgi-bin/dns.cgi?dns1=8.8.4.4',
      'http://admin:admin@192.168.0.1/',
      'http://192.168.0.1/actualizacion.apk',
      'http://192.168.0.1/visor.exe',
      'http://0xc0a80001/',
      'http://3232235521/',
    ]) {
      const leida = analizar(direccion)
      assert.equal(leida.nivel, 'rojo', direccion)
      assert.equal(leida.deTuRed, undefined, direccion)
    }
  })

  test('un sitio que te manda a tu red sigue siendo raro', () => {
    const final = combinarConEnriquecimiento(analizar('https://tienda-ejemplo.com.ar/'), {
      fallo: 'bloqueado',
      cadena: ['https://tienda-ejemplo.com.ar/', 'http://192.168.0.1/'],
      destino: 'http://192.168.0.1/',
      dominio: '192.168.0.1',
    })
    assert.equal(final.nivel, 'rojo')
  })

  test('nadie la puede denunciar para los demás', () => {
    for (const origen of ['reporte', 'openphish']) assert.equal(amenazaCreible({ nivel: 'rojo', origen }, '192.168.0.1'), null)
    assert.ok(amenazaCreible({ nivel: 'rojo', origen: 'reporte' }, '181.45.12.9'))
  })

  test('el consejo no dice que es una estafa ni que la revises en el sitio oficial', () => {
    const leida = analizar('http://192.168.0.1')
    assert.equal(consejoDe(leida), CONSEJO_EN_TU_RED)
    assert.equal(fraseSegunPedido(leida, 'sin_verificar'), 'Es una dirección de tu propia red')
    const aviso = avisoDelResultado(leida)
    assert.equal(aviso.sello, 'Gris')
    assert.equal(aviso.frase, 'Es una dirección de tu propia red')
    assert.equal(aviso.porque, leida.motivos[0])
    assert.notEqual(queHacer('gris'), CONSEJO_EN_TU_RED)
    assert.equal(consejoDe(analizar('http://181.45.12.9/')), queHacer('rojo'))
  })

  test('Faro dice por qué no se abrió', () => {
    const leida = analizar('http://192.168.0.1')
    assert.equal(contextoDe(leida, 'Sin verificar').motivo_sin_contenido, 'la dirección apunta a una red privada')
    assert.match(respuestaLocal('gris', leida.motivos, '¿A dónde me lleva?', 'simple', leida), /192\.168\.0\.1.*red privada/)
  })
})

describe('en un mensaje, un correo, un documento o un código', () => {
  const PARA_EL_WIFI = 'Hola, para cambiar la clave del wifi entrá a http://192.168.0.1 con el usuario que está en la etiqueta del módem. Avisame si te anda.'

  test('las instrucciones del wifi no son una estafa', () => {
    for (const leido of [analizarWhatsapp(PARA_EL_WIFI), analizarCorreo(`De: Soporte <soporte@fibra-norte.com.ar>\nAsunto: Tu módem nuevo\n\n${PARA_EL_WIFI}`)]) {
      assert.equal(leido.nivel, 'gris')
      assert.equal(leido.puntuacion, 0)
      assert.equal(consejoDe(leido), CONSEJO_EN_TU_RED)
      assert.equal(fraseSegunPedido(leido, 'sin_verificar'), 'Es una dirección de tu propia red')
    }
  })

  test('si además pide un código, vale lo que pide', () => {
    const leido = analizarWhatsapp(`${PARA_EL_WIFI} Y pasame el código de 6 números que te llegó por SMS.`)
    assert.equal(leido.nivel, 'rojo')
    assert.match(consejoDe(leido), /código/)
  })

  test('un manual que la nombra no queda con dudas', () => {
    const leido = leerTextoDeDocumento(`Manual del equipo. ${PARA_EL_WIFI}`, { direcciones: ['http://192.168.0.1/', 'http://router.local/', 'https://example.net/ayuda'] })
    assert.deepEqual(leido.enlaces.map((enlace) => enlace.host), ['example.net'])
    const raro = leerTextoDeDocumento('Manual del equipo.', { direcciones: ['http://192.168.0.1/cgi-bin/dns.cgi?dns1=8.8.4.4'] })
    assert.equal(raro.peor.nivel, 'rojo')
  })

  test('el código pegado en la impresora tampoco', () => {
    const { local } = leerQr('http://192.168.1.50/')
    assert.equal(local.nivel, 'gris')
    assert.equal(local.deTuRed, true)
  })
})

describe('en la extensión', () => {
  test('entrar al router no avisa ni pinta de rojo', () => {
    const local = analizar('http://192.168.0.1/login.html', { abierta: true })
    const estado = estadoDe(local, { indice: new Map() })
    assert.equal(estado.nivel, 'gris')
    assert.equal(urlParaAbrir(local), null)
    const ventana = ventanaDe(estado)
    assert.equal(ventana.frase, 'Es una dirección de tu propia red')
    assert.match(ventana.hacer, /^Entrá solo si/)
    assert.equal(marcaDeEnlace('http://192.168.0.1/'), null)
    assert.equal(marcaDeEnlace('http://181.45.12.9/').nivel, 'rojo')
  })

  test('una página de la red de la empresa se reconoce solo si está abierta', () => {
    const abierta = analizar('http://intranet/inicio', { abierta: true })
    assert.equal(abierta.deTuRed, true)
    assert.match(abierta.motivos[0], /^Lleva a intranet, un nombre de tu propia red/)
    assert.equal(analizar('http://intranet/inicio').deTuRed, undefined)
    assert.equal(analizar('http://intranet/inicio').sinFormato, true)
    assert.equal(ventanaDe(estadoDe(analizar('https://servicio-raro.xyz/'), { indice: new Map() })).frase, 'Mirá bien antes de seguir')
  })
})
