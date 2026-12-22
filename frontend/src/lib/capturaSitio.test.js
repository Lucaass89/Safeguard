import assert from 'node:assert/strict'
import { beforeEach, describe, test } from 'node:test'
import { convieneRepetir, fotoValida, olvidarFotos, pedirFoto, RUTA_FOTO, textoDeFallo } from './capturaSitio.js'

const URL_A = 'https://sitio.example.net/'
const IMAGEN = 'data:image/webp;base64,UklGRg=='
const responde = (cuerpo, tipo = 'application/json') => async () => new Response(typeof cuerpo === 'string' ? cuerpo : JSON.stringify(cuerpo), { headers: { 'content-type': tipo } })

describe('pedirFoto', () => {
  beforeEach(olvidarFotos)

  test('manda la dirección en el cuerpo y la sesión en la cabecera', async () => {
    let visto
    const foto = await pedirFoto(URL_A, {
      ficha: 'a.b.c',
      pedir: async (ruta, opciones) => {
        visto = { ruta, ...opciones }
        return responde({ imagen: IMAGEN, url: URL_A, titulo: 'Hola', pide: { clave: true } })()
      },
    })
    assert.equal(visto.ruta, RUTA_FOTO)
    assert.equal(visto.method, 'POST')
    assert.equal(visto.headers.authorization, 'Bearer a.b.c')
    assert.deepEqual(JSON.parse(visto.body), { url: URL_A })
    assert.equal(foto.imagen, IMAGEN)
    assert.deepEqual(foto.pide, { clave: true, tarjeta: false, codigo: false, datos: false })
  })

  test('sin sesión no pide nada', async () => {
    assert.deepEqual(await pedirFoto(URL_A, { pedir: () => assert.fail('no tenía que pedir') }), { fallo: 'sesion' })
  })

  test('no pide dos veces la misma foto, pero sí después de un fallo', async () => {
    let pedidos = 0
    const pedir = async () => {
      pedidos += 1
      return responde(pedidos === 1 ? { fallo: 'tiempo' } : { imagen: IMAGEN, url: URL_A })()
    }
    assert.deepEqual(await pedirFoto(URL_A, { ficha: 'a.b.c', pedir }), { fallo: 'tiempo' })
    await Promise.all([pedirFoto(URL_A, { ficha: 'a.b.c', pedir }), pedirFoto(URL_A, { ficha: 'a.b.c', pedir })])
    await pedirFoto(URL_A, { ficha: 'a.b.c', pedir })
    assert.equal(pedidos, 2)
  })

  test('si la función no está publicada o se corta, no se rompe', async () => {
    assert.deepEqual(await pedirFoto(URL_A, { ficha: 'a.b.c', pedir: responde('<!doctype html>', 'text/html') }), { fallo: 'sin_funcion' })
    assert.deepEqual(await pedirFoto(URL_A, { ficha: 'a.b.c', pedir: async () => { throw new TypeError('sin red') } }), { fallo: 'conexion' })
    assert.deepEqual(await pedirFoto(URL_A, { ficha: 'a.b.c', pedir: async () => { throw new DOMException('', 'TimeoutError') } }), { fallo: 'tiempo' })
    assert.deepEqual(await pedirFoto(URL_A, { ficha: 'a.b.c', pedir: responde({ cualquier: 'cosa' }) }), { fallo: 'conexion' })
  })
})

test('fotoValida solo acepta imágenes de verdad y recorta los textos', () => {
  assert.equal(fotoValida({ imagen: 'https://otro.example.org/foto.png' }), null)
  assert.equal(fotoValida({ imagen: 'data:image/svg+xml;base64,AAAA' }), null)
  assert.equal(fotoValida({ imagen: 'data:text/html;base64,AAAA' }), null)
  assert.equal(fotoValida(null), null)
  const foto = fotoValida({ imagen: IMAGEN, titulo: 'a'.repeat(500), url: 'javascript:alert(1)', ancho: -1, pide: { clave: 'sí' } })
  assert.equal(foto.titulo.length, 140)
  assert.deepEqual([foto.control, foto.orden], [false, false])
  const trabada = fotoValida({ imagen: IMAGEN, control: true, orden: 'sí' })
  assert.deepEqual([trabada.control, trabada.orden], [true, false])
  assert.equal(foto.url, '')
  assert.equal(foto.ancho, 412)
  assert.equal(foto.pide.clave, false)
  assert.equal(fotoValida({ imagen: null, descarga: 'banco.apk' }).descarga, 'banco.apk')
})

test('las zonas de la foto quedan adentro de la imagen', () => {
  const zona = { que: 'clave', x: 0.1, y: 0.5, w: 0.8, h: 0.06 }
  assert.deepEqual(fotoValida({ imagen: IMAGEN, zonas: [zona] }).zonas, [zona])
  assert.deepEqual(fotoValida({ imagen: IMAGEN, zonas: [{ ...zona, que: 'otra' }, { ...zona, y: 4 }, { ...zona, w: 'ancho' }, null] }).zonas, [])
  assert.deepEqual(fotoValida({ imagen: IMAGEN, zonas: [{ ...zona, x: -0.05, w: 1 }] }).zonas, [{ ...zona, x: 0, w: 1 }])
  assert.deepEqual(fotoValida({ imagen: IMAGEN, zonas: 'nada' }).zonas, [])
})

test('cada fallo tiene su explicación', () => {
  assert.match(textoDeFallo('limite'), /unos minutos/)
  assert.match(textoDeFallo('completo'), /Por hoy/)
  assert.equal(convieneRepetir('completo'), false)
  assert.match(textoDeFallo('cualquiera'), /No pudimos/)
  assert.equal(convieneRepetir('tiempo'), true)
  assert.equal(convieneRepetir('bloqueado'), false)
})
