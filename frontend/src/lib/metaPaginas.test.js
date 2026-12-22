import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { describe, test } from 'node:test'
import { esPrivada, existeRuta, htmlDePagina, metaDe, normalizarRuta, PAGINAS, robots, sitemap, SITIO } from './metaPaginas.js'

describe('meta de cada página', () => {
  test('cada página pública tiene título y descripción de largo razonable', () => {
    for (const [ruta, pagina] of Object.entries(PAGINAS)) {
      assert.ok(pagina.titulo.length > 10 && pagina.titulo.length <= 70, ruta)
      assert.ok(pagina.descripcion.length >= 50 && pagina.descripcion.length <= 170, ruta)
    }
  })

  test('normaliza la ruta', () => {
    assert.equal(normalizarRuta('/personas/'), '/personas')
    assert.equal(normalizarRuta('/empresas?x=1#y'), '/empresas')
    assert.equal(normalizarRuta(''), '/')
  })

  test('las privadas no se indexan y la canónica va a la portada', () => {
    assert.equal(esPrivada('/panel/historial'), true)
    assert.equal(esPrivada('/simulacion/abc'), true)
    assert.equal(esPrivada('/personas'), false)
    assert.equal(esPrivada('/panelito'), false)
    assert.deepEqual(
      [metaDe('/panel').indexar, metaDe('/panel').canonica],
      [false, `${SITIO}/`],
    )
    assert.equal(metaDe('/empresas/').canonica, `${SITIO}/empresas`)
    assert.equal(metaDe('/').canonica, `${SITIO}/`)
  })

  test('una dirección que no existe muestra la página no encontrada y no se indexa', () => {
    assert.equal(existeRuta('/no-existe'), false)
    assert.equal(existeRuta('/personas/'), true)
    assert.equal(existeRuta('/panel/historial'), true)
    assert.equal(existeRuta('/funcion/qr'), true)
    const datos = metaDe('/no-existe')
    assert.equal(datos.indexar, false)
    assert.match(datos.titulo, /^Página no encontrada/)
    assert.equal(datos.canonica, `${SITIO}/`)
    assert.equal(metaDe('/funcion/qr').indexar, true)
    assert.equal(metaDe('/').indexar, true)
  })

  test('el sitemap y el robots publicados coinciden con la lista', () => {
    const publicado = readFileSync(new URL('../../public/sitemap.xml', import.meta.url), 'utf8')
    const fecha = publicado.match(/<lastmod>([^<]+)<\/lastmod>/)[1]
    assert.equal(publicado, sitemap(fecha))
    assert.equal(readFileSync(new URL('../../public/robots.txt', import.meta.url), 'utf8'), robots())
    assert.match(robots(), /Disallow: \/panel\//)
  })
})

describe('html de cada página', () => {
  const base = readFileSync(new URL('../../index.html', import.meta.url), 'utf8')

  test('cada página pública sale con su título, descripción y canónica', () => {
    for (const ruta of Object.keys(PAGINAS)) {
      const html = htmlDePagina(base, ruta)
      const datos = metaDe(ruta)
      assert.ok(html.includes(`<title>${datos.titulo}</title>`), ruta)
      assert.ok(html.includes(`<link rel="canonical" href="${datos.canonica}"`), ruta)
      assert.ok(html.includes(`content="${datos.canonica}"`), ruta)
      assert.equal(html.split(datos.descripcion).length - 1 >= 3, true, ruta)
    }
  })

  test('robots bloquea las privadas con y sin barra final', () => {
    const texto = robots()
    assert.match(texto, /^Disallow: \/panel\$$/m)
    assert.match(texto, /^Disallow: \/ingresar\$$/m)
    assert.doesNotMatch(texto, /^Disallow: \/c$/m)
  })
})

test('vercel.json manda cada página pública a su propio html', () => {
  const vercel = JSON.parse(readFileSync(new URL('../../../vercel.json', import.meta.url), 'utf8'))
  for (const ruta of Object.keys(PAGINAS).filter((r) => r !== '/')) {
    assert.ok(vercel.rewrites.some((r) => r.source === ruta && r.destination === `${ruta}/index.html`), ruta)
  }
  assert.equal(vercel.rewrites.at(-1).destination, '/index.html')
})
