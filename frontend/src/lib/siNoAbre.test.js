import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { describe, test } from 'node:test'
import vm from 'node:vm'

const leer = (archivo) => readFileSync(new URL(`../../${archivo}`, import.meta.url), 'utf8')
const CODIGO = leer('index.html').match(/<script id="sg-si-no-abre">([\s\S]*?)<\/script>/)?.[1]
const ORIGEN = 'https://safeguard-ar.vercel.app'

function almacenDePrueba(datos = new Map()) {
  return { datos, getItem: (clave) => datos.get(clave) ?? null, setItem: (clave, valor) => datos.set(clave, valor) }
}

const recienRecargada = () => almacenDePrueba(new Map([['sg-reapertura', String(Date.now() - 5_000)]]))

function abrir({ conCuerpo = true, conModulos = true, clase = '', conexion = true, almacen = recienRecargada() } = {}) {
  const oyentes = { window: [], document: [] }
  const avisos = []
  let recargas = 0
  const crear = (etiqueta) => {
    const boton = {}
    return {
      etiqueta,
      ...(conModulos ? { noModule: false } : {}),
      setAttribute() {},
      querySelector: () => boton,
      boton,
    }
  }
  const document = {
    body: null,
    documentElement: { className: clase },
    createElement: crear,
    querySelector: (selector) => (selector === '.sg-sin-abrir' ? (avisos[0] ?? null) : null),
    addEventListener: (tipo, funcion) => oyentes.document.push(funcion),
  }
  const cuerpo = { appendChild: (nodo) => avisos.push(nodo) }
  if (conCuerpo) document.body = cuerpo
  const window = { addEventListener: (tipo, funcion, captura) => oyentes.window.push({ tipo, funcion, captura }) }
  const location = { origin: ORIGEN, reload: () => (recargas += 1) }
  vm.runInNewContext(CODIGO, { window, document, location, sessionStorage: almacen, navigator: { onLine: conexion } })
  return {
    window,
    avisos,
    recargas: () => recargas,
    oyentes: oyentes.window,
    fallar: (evento) => oyentes.window.forEach(({ funcion }) => funcion({ target: window, ...evento })),
    terminarDeLeer() {
      document.body = cuerpo
      oyentes.document.forEach((funcion) => funcion())
    },
  }
}

const programa = { tagName: 'SCRIPT', src: `${ORIGEN}/assets/index-abc.js` }
const estilos = { tagName: 'LINK', rel: 'stylesheet', href: `${ORIGEN}/assets/index-abc.css` }

describe('si el sitio no llega a abrir', () => {
  test('está en la página, antes que nada de lo que puede fallar', () => {
    const html = leer('index.html')
    assert.ok(CODIGO)
    assert.ok(html.indexOf('sg-si-no-abre') < html.indexOf('fonts.googleapis.com'))
    assert.ok(html.indexOf('sg-si-no-abre') < html.indexOf('type="module"'))
  })

  test('la primera vez vuelve a pedir la página sola, por si la que tenía guardada quedó vieja', () => {
    const almacen = almacenDePrueba()
    const mundo = abrir({ almacen })
    mundo.fallar({ target: programa })
    mundo.fallar({ target: estilos })
    assert.equal(mundo.recargas(), 1)
    assert.equal(mundo.avisos.length, 0)
    const recargada = abrir({ almacen })
    recargada.fallar({ target: programa })
    assert.equal(recargada.recargas(), 0)
    assert.equal(recargada.avisos.length, 1)
  })

  test('no insiste sin conexión ni si no puede anotar que ya probó', () => {
    const bloqueado = { getItem: () => null, setItem: () => { throw new Error('SecurityError') } }
    for (const opciones of [{ almacen: almacenDePrueba(), conexion: false }, { almacen: bloqueado }]) {
      const mundo = abrir(opciones)
      mundo.fallar({ target: programa })
      assert.equal(mundo.recargas(), 0)
      assert.equal(mundo.avisos.length, 1)
    }
  })

  test('si no bajan los programas o los estilos, avisa y deja probar de nuevo', () => {
    for (const nodo of [programa, estilos]) {
      const mundo = abrir()
      mundo.fallar({ target: nodo })
      assert.equal(mundo.avisos.length, 1)
      assert.match(mundo.avisos[0].innerHTML, /Fijate si tenés conexión y probá de nuevo/)
      mundo.avisos[0].boton.onclick()
      assert.equal(mundo.recargas(), 1)
    }
  })

  test('dice qué actualizar según dónde se abre', () => {
    for (const [clase, texto] of [['', /actualizá el navegador\./], ['sg-app', /actualizá las apps del celular desde Play Store\./]]) {
      const mundo = abrir({ clase })
      mundo.fallar({ target: programa })
      assert.match(mundo.avisos[0].innerHTML, texto)
    }
  })

  test('escucha las fallas de cada archivo, que no suben hasta la ventana', () => {
    assert.deepEqual(
      abrir().oyentes.map(({ tipo, captura }) => [tipo, captura]),
      [['error', true]],
    )
  })

  test('si fallan varios archivos, el aviso sale una sola vez', () => {
    const mundo = abrir()
    mundo.fallar({ target: programa })
    mundo.fallar({ target: estilos })
    assert.equal(mundo.avisos.length, 1)
  })

  test('si la falla llega antes que el cuerpo de la página, avisa apenas puede', () => {
    const mundo = abrir({ conCuerpo: false })
    mundo.fallar({ target: estilos })
    assert.equal(mundo.avisos.length, 0)
    mundo.window.sgAbierta = true
    mundo.terminarDeLeer()
    assert.equal(mundo.avisos.length, 1)
  })

  test('también avisa si el navegador es tan viejo que no entiende el programa', () => {
    const roto = abrir()
    roto.fallar({ filename: `${ORIGEN}/assets/index-abc.js`, message: 'SyntaxError' })
    assert.equal(roto.avisos.length, 1)
    assert.equal(abrir({ conModulos: false }).avisos.length, 1)
  })

  test('no molesta por lo que no hace falta para abrir', () => {
    const mundo = abrir()
    mundo.fallar({ target: { tagName: 'IMG', src: `${ORIGEN}/favicon.svg` } })
    mundo.fallar({ target: { tagName: 'LINK', rel: 'icon', href: `${ORIGEN}/favicon.svg` } })
    mundo.fallar({ target: { tagName: 'LINK', rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2' } })
    mundo.fallar({ filename: 'chrome-extension://abc/contenido.js', message: 'Error' })
    assert.equal(mundo.avisos.length, 0)
  })

  test('una vez abierto, de las fallas se encarga cada página', () => {
    assert.match(leer('src/main.jsx'), /^window\.sgAbierta = true$/m)
    const mundo = abrir()
    mundo.window.sgAbierta = true
    mundo.fallar({ target: programa })
    assert.equal(mundo.avisos.length, 0)
  })
})
