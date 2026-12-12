import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  destinoDeResultado,
  indiceDeAmenazas,
  marcaDeResultado,
  marcasDeResultados,
  MAX_RESULTADOS,
  NOMBRES_CIRCULO,
  textoCirculo,
} from './extension.js'

const GOOGLE = 'https://www.google.com/search?q=ole'
const BING = 'https://www.bing.com/search?q=ole'
const DDG = 'https://duckduckgo.com/?q=ole'
const indice = indiceDeAmenazas([{ dominio: 'bna-acceso.com', nivel: 'rojo', motivo: 'Denunciado como falso.' }])

test('un resultado de Google con enlace directo da esa dirección, sin la parte después de #', () => {
  assert.equal(destinoDeResultado('https://www.ole.com.ar/river#comentarios', GOOGLE), 'https://www.ole.com.ar/river')
})

test('un resultado de Google que pasa por /url da la dirección de destino', () => {
  assert.equal(
    destinoDeResultado('/url?q=https://www.clarin.com/&sa=U&ved=abc', 'https://www.google.com.ar/search?q=x'),
    'https://www.clarin.com/',
  )
})

test('un resultado de Bing con el destino cifrado da la dirección real', () => {
  const href = 'https://www.bing.com/ck/a?!&&p=abc&u=a1aHR0cHM6Ly93d3cuY2xhcmluLmNvbS9wb2xpdGljYS9ub3RhLmh0bWw&ntb=1'
  assert.equal(destinoDeResultado(href, BING), 'https://www.clarin.com/politica/nota.html')
})

test('un resultado de DuckDuckGo que pasa por /l/ da la dirección real', () => {
  const href = 'https://duckduckgo.com/l/?uddg=https%3A%2F%2Fwww.lanacion.com.ar%2F&rut=abc'
  assert.equal(destinoDeResultado(href, DDG), 'https://www.lanacion.com.ar/')
})

test('los enlaces internos del buscador y los que no son páginas no llevan círculo', () => {
  assert.equal(destinoDeResultado('/search?q=otra', GOOGLE), null)
  assert.equal(destinoDeResultado('https://maps.google.com/', GOOGLE), null)
  assert.equal(destinoDeResultado('https://www.bing.com/images', BING), null)
  assert.equal(destinoDeResultado('javascript:void(0)', GOOGLE), null)
  assert.equal(destinoDeResultado('https://www.bing.com/ck/a?u=xx', BING), null)
  assert.equal(destinoDeResultado('/url?q=javascript:alert(1)', GOOGLE), null)
})

test('un sitio sin señales da verde y el texto aclara que no es una garantía', () => {
  const marca = marcaDeResultado('https://www.clarin.com/', indice)
  assert.equal(marca.nivel, 'verde')
  assert.match(marca.texto, /^SafeLink · Verde: no vemos señales en la dirección\. No garantiza que sea seguro/)
})

test('un dominio de la lista de amenazas da rojo con su motivo', () => {
  const marca = marcaDeResultado('https://bna-acceso.com/ingresar', indice)
  assert.equal(marca.nivel, 'rojo')
  assert.ok(marca.texto.startsWith(`SafeLink · ${NOMBRES_CIRCULO.rojo}. `))
})

test('una imitación de marca da rojo aunque no esté en la lista', () => {
  assert.equal(marcaDeResultado('http://mercadopago-validar-cuenta.xyz/login', indice).nivel, 'rojo')
})

test('sin la lista de amenazas, lo que daría verde queda en gris', () => {
  assert.equal(marcaDeResultado('https://www.clarin.com/', null).nivel, 'gris')
})

test('el texto de amarillo o rojo trae el primer motivo', () => {
  assert.equal(textoCirculo({ nivel: 'amarillo', motivos: ['El final .click se usa mucho en sitios truchos.'] }),
    'SafeLink · Amarillo: hay algo raro. El final .click se usa mucho en sitios truchos.')
  assert.equal(textoCirculo({ nivel: 'gris', motivos: [] }), 'SafeLink · Gris: no lo podemos revisar.')
})

test('las marcas se devuelven por el enlace tal como está en la página, ya resuelto', () => {
  const marcas = marcasDeResultados(
    ['/url?q=https://bna-acceso.com/ingresar', 'https://www.clarin.com/', '/search?q=otra'],
    GOOGLE,
    indice,
  )
  assert.deepEqual(Object.keys(marcas), ['/url?q=https://bna-acceso.com/ingresar', 'https://www.clarin.com/'])
  assert.equal(marcas['/url?q=https://bna-acceso.com/ingresar'].nivel, 'rojo')
  assert.equal(marcas['https://www.clarin.com/'].nivel, 'verde')
})

test('se revisan como mucho MAX_RESULTADOS enlaces por vez y se saltean los inválidos', () => {
  const urls = Array.from({ length: MAX_RESULTADOS + 10 }, (_, i) => `https://sitio${i}.com.ar/`)
  const marcas = marcasDeResultados([...urls.slice(0, 2), 42, 'x'.repeat(5000), ...urls.slice(2)], GOOGLE, indice)
  assert.equal(Object.keys(marcas).length, MAX_RESULTADOS - 2)
  assert.deepEqual(marcasDeResultados('no es una lista', GOOGLE, indice), {})
})
