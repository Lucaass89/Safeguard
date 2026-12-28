import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { armarCorreo } from '../../eval/armarArchivos.js'
import { analizar } from './analisis.js'
import { ENLACES_MAXIMOS } from './ordenes.js'
import { prepararCorreo, prepararEnlace, prepararMensaje } from './lecturaLocal.js'
import { cerrarPlan, ENLACES_QUE_SE_ABREN, enlacesParaAbrir, nombreDelEnlace, peorAmenaza } from './variosEnlaces.js'

const leidos = (...direcciones) => direcciones.map((direccion) => analizar(direccion))
const urls = ({ abren }) => abren.map((enlace) => enlace.url)
const muchos = (cuantos, camino = '') => Array.from({ length: cuantos }, (_, indice) => `https://sitio-comun${indice}.com/${camino}`)

const abre = (url, mas = {}) => ({ destino: url, cadena: [url], estado: 200, dominio: new URL(url).hostname.split('.').slice(-2).join('.'), edad_dias: 4000, ...mas })
const lleva = (url, destino, mas = {}) => ({ ...abre(destino, mas), cadena: [url, destino] })

function servidor(respuestas = {}, lista = {}) {
  const pedidos = []
  const consultados = []
  return {
    pedidos,
    consultados,
    abrir: async (url) => {
      pedidos.push(url)
      return url in respuestas ? respuestas[url] : abre(url)
    },
    consultar: async (nombres) => {
      consultados.push(...nombres)
      return { amenazas: new Map(nombres.filter((nombre) => lista[nombre]).map((nombre) => [nombre, { dominio: nombre, ...lista[nombre] }])), fallo: null }
    },
  }
}

const DENUNCIADO = { nivel: 'rojo', origen: 'openphish' }

describe('qué enlaces se abren', () => {
  test('saltea lo que no se puede abrir', () => {
    assert.deepEqual(urls(enlacesParaAbrir([{ sinSitio: true }, { demasiadoLarga: true }, { url: 'x' }])), ['x'])
    assert.deepEqual(urls(enlacesParaAbrir([])), [])
    assert.deepEqual(urls(enlacesParaAbrir(undefined)), [])
  })

  test('no gasta un lugar en el sitio oficial ni en un chat si hay otro que no se conoce', () => {
    const enlaces = leidos('https://wa.me/5491155551234', 'https://www.argentina.gob.ar/anses', 'https://www.mercadolibre.com.ar/x', 'https://tramites-hoy.com/turno')
    assert.deepEqual(urls(enlacesParaAbrir(enlaces)), ['https://tramites-hoy.com/turno'])
    assert.deepEqual(urls(enlacesParaAbrir(enlaces.slice(0, 3))), ['https://wa.me/5491155551234'])
  })

  test('si entran todos, los abre todos, aunque sean del mismo sitio', () => {
    const eleccion = enlacesParaAbrir(leidos('https://tienda-linda.com/', 'https://tienda-linda.com/oferta', 'https://bit.ly/abc', 'https://bit.ly/def'))
    assert.equal(eleccion.abren.length, 4)
    assert.equal(eleccion.completo, true)
    assert.equal(eleccion.quedan, false)
  })

  test('si no entran todos, abre uno de cada sitio y primero los denunciados', () => {
    const enlaces = leidos('https://sitio-comun0.com/', 'https://sitio-comun0.com/b', ...muchos(8, 'a'))
    const eleccion = enlacesParaAbrir(enlaces, { denunciado: (enlace) => enlace.dominio === 'sitio-comun7.com' })
    assert.deepEqual(urls(eleccion), ['https://sitio-comun7.com/a', 'https://sitio-comun0.com/', 'https://sitio-comun1.com/a', 'https://sitio-comun2.com/a', 'https://sitio-comun3.com/a'])
    assert.equal(eleccion.abren.length, ENLACES_QUE_SE_ABREN)
    assert.equal(eleccion.completo, false)
    assert.equal(eleccion.quedan, true)
  })

  test('después de los denunciados van los acortadores, que no dejan ver a dónde llevan', () => {
    const enlaces = [...leidos(...muchos(7, 'a')), ...leidos('https://bit.ly/abc')]
    assert.deepEqual(urls(enlacesParaAbrir(enlaces)).slice(0, 2), ['https://bit.ly/abc', 'https://sitio-comun0.com/a'])
    assert.equal(urls(enlacesParaAbrir(enlaces, { denunciado: (enlace) => enlace.dominio === 'sitio-comun6.com' }))[0], 'https://sitio-comun6.com/a')
  })

  test('el enlace para darse de baja no se abre si hay otro, pero cuenta como sin abrir', () => {
    const [tienda, baja] = leidos('https://tienda-linda.com/', 'https://envios.example.net/baja')
    const eleccion = enlacesParaAbrir([tienda, { ...baja, deBaja: true }])
    assert.deepEqual(urls(eleccion), ['https://tienda-linda.com/'])
    assert.equal(eleccion.completo, true)
    assert.equal(eleccion.quedan, true)
    assert.deepEqual(urls(enlacesParaAbrir([{ ...baja, deBaja: true }])), ['https://envios.example.net/baja'])
  })
})

test('peorAmenaza elige la más grave', () => {
  const amenazas = new Map([['a.com', { nivel: 'amarillo' }], ['b.com', { nivel: 'rojo' }]])
  assert.equal(peorAmenaza(amenazas).nivel, 'rojo')
  assert.equal(peorAmenaza(amenazas, ['a.com', 'c.com']).nivel, 'amarillo')
  assert.equal(peorAmenaza(new Map()), null)
})

test('nombreDelEnlace dice con qué nombre se reconoce', () => {
  const [acortador, pagina, comun, largo] = leidos('https://bit.ly/3xYz', 'https://sites.google.com/view/a', 'https://www.tienda-linda.com/oferta', `https://bit.ly/${'a'.repeat(60)}`)
  assert.equal(nombreDelEnlace(acortador), 'bit.ly/3xYz')
  assert.equal(nombreDelEnlace(pagina), 'sites.google.com')
  assert.equal(nombreDelEnlace(comun), 'tienda-linda.com')
  assert.ok(nombreDelEnlace(largo).length <= 41)
})

describe('un mensaje con varios enlaces', () => {
  const cerrar = (texto, ...datos) => {
    const herramientas = servidor(...datos)
    return cerrarPlan(prepararMensaje(texto), herramientas).then((final) => ({ final, ...herramientas }))
  }

  test('el que decide es el peor, aunque sea el segundo', async () => {
    const malo = 'https://bit.ly/malo'
    const { final, pedidos } = await cerrar(`Mirá https://bit.ly/abc y también ${malo} cuando puedas, dale?`, {
      'https://bit.ly/abc': lleva('https://bit.ly/abc', 'https://www.ejemplo-comun.com/'),
      [malo]: lleva(malo, 'http://galicia-validar.xyz/login', { edad_dias: 2 }),
    })
    assert.deepEqual(pedidos, ['https://bit.ly/abc', malo])
    assert.equal(final.nivel, 'rojo')
    assert.equal(final.revision.url, malo)
    assert.equal(final.dominioDestino, 'galicia-validar.xyz')
    assert.ok(final.motivos.includes('Trae enlaces a 2 sitios: el que más dudas da es bit.ly/malo.'))
  })

  test('dos acortadores que llevan a sitios comunes quedan en verde', async () => {
    const { final } = await cerrar('Mirá https://bit.ly/abc y también https://bit.ly/def cuando puedas, dale?', {
      'https://bit.ly/abc': lleva('https://bit.ly/abc', 'https://www.ejemplo-comun.com/'),
      'https://bit.ly/def': lleva('https://bit.ly/def', 'https://otro-comun.com/'),
    })
    assert.equal(final.nivel, 'verde')
  })

  test('si a uno no se lo pudo verificar, no da verde y dice cuál es', async () => {
    for (const respuesta of [null, { error: 'x', fallo: 'tiempo', cadena: ['https://caido.com/x'], destino: 'https://caido.com/x', dominio: 'caido.com' }]) {
      const { final } = await cerrar('Mirá https://tienda-linda.com/oferta y también https://caido.com/x cuando puedas, dale?', { 'https://caido.com/x': respuesta })
      assert.equal(final.nivel, 'gris')
      assert.ok(final.motivos.includes('Trae enlaces a 2 sitios: no pudimos verificar caido.com.'))
    }
  })

  test('un acortador que se pudo seguir no tapa a otro enlace que no se puede verificar', async () => {
    const { final } = await cerrar('Mirá https://bit.ly/abc y completá https://sites.google.com/view/algo cuando puedas', {
      'https://bit.ly/abc': lleva('https://bit.ly/abc', 'https://www.ejemplo-comun.com/'),
    })
    assert.equal(final.nivel, 'gris')
  })

  test('busca todos los dominios en la lista de denunciados, no solo el del enlace que abre', async () => {
    const { final, consultados } = await cerrar('Mirá https://tienda-linda.com/a https://otra-cosa.com/b https://denunciado.com/c cuando puedas', {}, { 'denunciado.com': DENUNCIADO })
    assert.deepEqual(consultados, ['tienda-linda.com', 'otra-cosa.com', 'denunciado.com'])
    assert.equal(final.nivel, 'rojo')
    assert.match(final.motivos.join(' '), /El dominio denunciado\.com aparece en la lista pública de phishing/)
  })

  test('encuentra al denunciado aunque la lista tenga el sitio con su subdominio', async () => {
    const lista = { 'ingreso.sitio-comun3.com': DENUNCIADO }
    const uno = servidor({}, lista)
    const solo = await cerrarPlan(prepararEnlace('https://www.ingreso.sitio-comun3.com/clave'), uno)
    assert.equal(solo.nivel, 'rojo')
    assert.match(solo.motivos[0], /Este dominio aparece en la lista pública de phishing/)
    assert.equal((await cerrarPlan(prepararEnlace('https://otra.ingreso.sitio-comun3.com/'), servidor({}, lista))).nivel, 'rojo')
    assert.equal((await cerrarPlan(prepararEnlace('https://sitio-comun3.com/'), servidor({}, lista))).nivel, 'verde')

    const { final, pedidos } = await cerrar(`Lista: ${muchos(8).join(' ')} https://ingreso.sitio-comun3.com/clave`, {}, { 'ingreso.sitio-comun3.com': DENUNCIADO })
    assert.equal(pedidos[0], 'https://ingreso.sitio-comun3.com/clave')
    assert.equal(final.nivel, 'rojo')
    assert.match(final.motivos.join(' '), /El dominio ingreso\.sitio-comun3\.com aparece en la lista/)
  })

  test('si el enlace redirige a un subdominio denunciado, también lo encuentra', async () => {
    const url = 'https://tienda-linda.com/promo'
    const { final, consultados } = await cerrar(`Mirá ${url} cuando puedas, dale?`, { [url]: lleva(url, 'https://premios.sitio-raro.com/ya') }, { 'premios.sitio-raro.com': DENUNCIADO })
    assert.deepEqual(consultados, ['tienda-linda.com', 'sitio-raro.com', 'premios.sitio-raro.com'])
    assert.equal(final.nivel, 'rojo')
  })

  test('una redirección al mismo sitio con www no vuelve a preguntar por la lista', async () => {
    const url = 'https://tienda-linda.com/promo'
    const { final, consultados } = await cerrar(`Mirá ${url} cuando puedas, dale?`, { [url]: lleva(url, 'https://www.tienda-linda.com/promo') })
    assert.deepEqual(consultados, ['tienda-linda.com'])
    assert.equal(final.nivel, 'verde')
  })

  test('también busca a dónde lleva cada acortador', async () => {
    const { final } = await cerrar('Mirá https://bit.ly/abc y también https://bit.ly/def cuando puedas, dale?', {
      'https://bit.ly/abc': lleva('https://bit.ly/abc', 'https://www.ejemplo-comun.com/'),
      'https://bit.ly/def': lleva('https://bit.ly/def', 'https://denunciado.com/'),
    }, { 'denunciado.com': DENUNCIADO })
    assert.equal(final.nivel, 'rojo')
    assert.equal(final.dominioDestino, 'denunciado.com')
  })

  test('con más sitios de los que se abren, lo dice', async () => {
    const { final, pedidos } = await cerrar(`Lista: ${muchos(8).join(' ')}`)
    assert.equal(pedidos.length, ENLACES_QUE_SE_ABREN)
    assert.equal(final.nivel, 'verde')
    assert.ok(final.motivos.includes('Trae enlaces a 8 sitios: abrimos 5 y de los demás miramos la dirección.'))
  })

  test('con más sitios de los que se abren, el denunciado se abre igual y decide', async () => {
    const { final, pedidos } = await cerrar(`Lista: ${muchos(8).join(' ')} https://denunciado.com/`, {}, { 'denunciado.com': DENUNCIADO })
    assert.equal(pedidos[0], 'https://denunciado.com/')
    assert.equal(final.nivel, 'rojo')
  })

  test('con más sitios de los que se abren, solo el primero que falla lo deja en gris', async () => {
    const caido = (url) => ({ [url]: { error: 'x', fallo: 'tiempo', cadena: [url], destino: url, dominio: new URL(url).hostname } })
    const [primero, , tercero] = muchos(8)
    assert.equal((await cerrar(`Lista: ${muchos(8).join(' ')}`, caido(tercero))).final.nivel, 'verde')
    assert.equal((await cerrar(`Lista: ${muchos(8).join(' ')}`, caido(primero))).final.nivel, 'gris')
  })

  test('más enlaces de los que se pueden mirar dan gris y lo dice', async () => {
    const texto = muchos(ENLACES_MAXIMOS + 5).join(' ')
    const { final } = await cerrar(texto)
    assert.equal(final.nivel, 'gris')
    assert.ok(final.motivos.includes('Trae demasiados enlaces para mirarlos todos.'))
  })

  test('sin enlaces no pregunta nada', async () => {
    const { final, pedidos, consultados } = await cerrar('Hola, ¿cómo estás? Nos vemos a las 8 en casa')
    assert.deepEqual([pedidos, consultados], [[], []])
    assert.equal(final.nivel, 'verde')
    assert.equal(final.revision, undefined)
  })

  test('si no se pudo consultar la lista de denunciados, no da verde', async () => {
    const herramientas = { ...servidor(), consultar: async () => ({ amenazas: new Map(), fallo: { message: 'sin red' } }) }
    const final = await cerrarPlan(prepararMensaje('Mirá https://tienda-linda.com/oferta cuando puedas'), herramientas)
    assert.equal(final.nivel, 'gris')
    assert.equal(final.revision.fallo, true)
  })
})

describe('un correo con varios enlaces', () => {
  const correo = (html, resto = {}) => prepararCorreo(armarCorreo({ de: 'Tienda <hola@tienda-linda.com>', asunto: 'Novedades', html: `<p>Hola, te contamos las novedades de este mes en la tienda</p>${html}`, ...resto }))
  const cerrar = async (html, respuestas, lista, resto) => {
    const herramientas = servidor(respuestas, lista)
    return { final: await cerrarPlan(await correo(html, resto), herramientas), ...herramientas }
  }

  test('no dice que te manda a otro sitio si el enlace abre lo que muestra', async () => {
    const { final } = await cerrar('<a href="https://otra-tienda.com/">Ver</a>')
    assert.equal(final.nivel, 'verde')
    assert.equal(final.dominioDestino, 'otra-tienda.com')
    assert.equal(final.destino, undefined)
    assert.doesNotMatch(final.motivos.join(' '), /te manda a otro sitio/)
  })

  test('si de verdad te manda a otro, lo dice', async () => {
    const url = 'https://otra-tienda.com/'
    const { final } = await cerrar(`<a href="${url}">Ver</a>`, { [url]: lleva(url, 'https://tercera.com/') })
    assert.match(final.motivos.join(' '), /La dirección te manda a otro sitio: tercera\.com\./)
  })

  test('mira el dominio nuevo aunque antes estén las redes y la propia tienda', async () => {
    const nuevo = 'https://nuevo-sitio-raro.com/'
    const { final, pedidos } = await cerrar(`<a href="https://www.instagram.com/tienda">Instagram</a> <a href="https://www.tienda-linda.com/">Tienda</a> <a href="${nuevo}">Oferta</a>`, { [nuevo]: abre(nuevo, { edad_dias: 3 }) })
    assert.deepEqual(pedidos, ['https://www.tienda-linda.com/', nuevo])
    assert.equal(final.nivel, 'amarillo')
    assert.doesNotMatch(final.motivos.join(' '), /ni enlaces raros/)
  })

  test('no toca el enlace para darse de baja', async () => {
    const { final, pedidos } = await cerrar('<a href="https://www.tienda-linda.com/ofertas">Ver las ofertas</a> <a href="https://envios.example.net/u?id=1">Darme de baja</a> <a href="https://otro.example.org/unsubscribe?id=1">acá</a>')
    assert.deepEqual(pedidos, ['https://www.tienda-linda.com/ofertas'])
    assert.equal(final.nivel, 'verde')
    assert.match(final.motivos.join(' '), /abrimos 1 y de los demás miramos la dirección/)
  })

  test('con un adjunto que no se pudo abrir sigue en gris aunque el acortador lleve a un sitio común', async () => {
    const url = 'https://bit.ly/abc'
    const { final } = await cerrar(`<a href="${url}">Ver</a>`, { [url]: lleva(url, 'https://www.ejemplo-comun.com/') }, {}, {
      adjuntos: [{ nombre: 'fotos.7z', tipo: 'application/octet-stream', datos: Uint8Array.from([0x37, 0x7a, 0xbc, 0xaf, 0x27, 0x1c, 0, 4, 1, 2, 3, 4, 5, 6]) }],
    })
    assert.equal(final.nivel, 'gris')
  })
})

describe('un enlace solo', () => {
  test('se cierra como siempre', async () => {
    const url = 'https://bit.ly/abc'
    const final = await cerrarPlan(prepararEnlace(url), servidor({ [url]: lleva(url, 'https://denunciado.com/') }, { 'denunciado.com': { nivel: 'rojo', veces_reportado: 1 } }))
    assert.equal(final.nivel, 'rojo')
    assert.ok(final.motivos.includes('Este dominio ya fue denunciado en la base de SafeLink.'))
    assert.equal(final.motivos.some((motivo) => motivo.startsWith('Trae enlaces')), false)
  })

  test('uno que no se puede abrir no pregunta nada', async () => {
    const herramientas = servidor()
    const final = await cerrarPlan(prepararEnlace('javascript:alert(1)'), herramientas)
    assert.equal(final.nivel, 'rojo')
    assert.deepEqual([herramientas.pedidos, herramientas.consultados], [[], []])
    assert.equal(await cerrarPlan(null, herramientas), null)
  })
})
