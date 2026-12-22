import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { numerosDe } from './marcasVista.js'
import { hojasDeVista, juntarRenglones, zonasDePagina } from './vistaPdf.js'

const DIEZ = 'a'.repeat(10)
const pagina = {
  numero: 1,
  ancho: 600,
  alto: 800,
  imagen: 'data:image/jpeg;base64,AA==',
  piezas: [
    { desde: 0, hasta: 10, texto: DIEZ, x: 0.1, y: 0.1, w: 0.2, h: 0.02 },
    { desde: 10, hasta: 20, texto: DIEZ, x: 0.31, y: 0.1, w: 0.2, h: 0.02 },
    { desde: 20, hasta: 30, texto: DIEZ, x: 0.1, y: 0.2, w: 0.2, h: 0.02 },
  ],
  enlaces: [
    { url: 'https://robo.example.net/a', x: 0.1, y: 0.5, w: 0.3, h: 0.05 },
    { url: 'https://robo.example.net/b', x: 0.1, y: 0.6, w: 0.3, h: 0.05 },
  ],
  codigos: [{ texto: 'https://robo.example.net/qr', x: 0.7, y: 0.7, w: 0.2, h: 0.2 }],
}

const resultado = {
  nivel: 'rojo',
  enlaces: [],
  evidencias: [{ desde: 5, hasta: 25, texto: 'Pide tu clave.' }],
  paginas: { lista: [pagina, { numero: 2, imagen: null, piezas: [], enlaces: [], codigos: [] }], total: 5, fallo: null },
}
const numeros = numerosDe(['Pide tu clave.', 'El PDF habla de Galicia, pero el enlace va a example.net.'])

describe('zonasDePagina', () => {
  const zonas = zonasDePagina(pagina, resultado, numeros)

  test('la pista se dibuja renglón por renglón y el número va una sola vez', () => {
    const deTexto = zonas.filter((zona) => zona.tipo === 'texto')
    assert.equal(deTexto.length, 2)
    assert.deepEqual(deTexto.map((zona) => zona.numero), [1, null])
    assert.ok(Math.abs(deTexto[0].x - 0.2) < 1e-9)
    assert.ok(Math.abs(deTexto[0].x + deTexto[0].w - 0.51) < 1e-9)
    assert.ok(Math.abs(deTexto[1].w - 0.1) < 1e-9)
  })

  test('la marca cae sobre las palabras aunque las letras midan distinto', () => {
    const texto = 'illi mmmm illi'
    const sola = (pareja) => {
      const caso = { ...resultado, evidencias: [{ desde: 5, hasta: 9, texto: 'Pide tu clave.' }] }
      return zonasDePagina({ ...pagina, piezas: [{ desde: 0, hasta: texto.length, texto, pareja, x: 0, y: 0.1, w: 1, h: 0.02 }], enlaces: [], codigos: [] }, caso, numeros)[0]
    }
    const izquierda = (4 * 222 + 278) / (8 * 222 + 4 * 833 + 2 * 278)
    assert.ok(Math.abs(sola(false).x - izquierda) < 1e-9)
    assert.ok(Math.abs(sola(false).x + sola(false).w - (1 - izquierda)) < 1e-9)
    assert.ok(Math.abs(sola(true).x - 5 / 14) < 1e-9)
  })

  test('cada botón dice a qué sitio lleva, sin repetirlo', () => {
    const enlaces = zonas.filter((zona) => zona.tipo === 'enlace')
    assert.deepEqual(enlaces.map((zona) => [zona.host, zona.nivel, zona.numero]), [['robo.example.net', 'rojo', 2], [null, 'rojo', null]])
  })

  test('el QR dice a dónde lleva', () => {
    assert.equal(zonas.find((zona) => zona.tipo === 'qr').host, 'robo.example.net')
  })

  test('en una hoja cada número aparece una vez, en lo primero que se lee', () => {
    const repetido = { ...resultado, evidencias: [{ desde: 20, hasta: 30, texto: 'Pide tu clave.' }, { desde: 0, hasta: 8, texto: 'Pide tu clave.' }] }
    const deTexto = zonasDePagina(pagina, repetido, numeros).filter((zona) => zona.tipo === 'texto')
    assert.deepEqual(deTexto.map((zona) => [zona.y, zona.numero]).sort((a, b) => a[0] - b[0]), [[0.1, 1], [0.2, null]])
  })

  test('avisa cuando el enlace ocupa toda la hoja', () => {
    const entera = zonasDePagina({ ...pagina, enlaces: [{ url: 'https://robo.example.net', x: 0, y: 0, w: 1, h: 0.9 }], codigos: [] }, resultado, numeros)
    assert.equal(entera[0].entera, true)
  })
})

test('juntarRenglones no une columnas separadas', () => {
  assert.equal(juntarRenglones([{ x: 0.1, y: 0.1, w: 0.1, h: 0.02 }, { x: 0.6, y: 0.1, w: 0.1, h: 0.02 }]).length, 2)
  assert.deepEqual(juntarRenglones([]), [])
})

test('hojasDeVista muestra las hojas dibujadas y cuenta las que faltan', () => {
  const vista = hojasDeVista(resultado, numeros)
  assert.equal(vista.hojas.length, 1)
  assert.equal(vista.faltan, 4)
  assert.deepEqual(hojasDeVista({}, numeros), { hojas: [], total: 0, faltan: 0 })
})
