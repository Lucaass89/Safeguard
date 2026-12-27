import assert from 'node:assert/strict'
import { test } from 'node:test'
import { codigosDeFoto, codigosDeImagenes } from './imagenesConQr.js'

const imagen = (largo, tipo = 'image/png') => ({ bytes: new Uint8Array(largo), tipo })

test('junta los códigos de cada imagen y saltea las muy chicas o muy grandes', async () => {
  const vistas = []
  const leer = async (bytes) => {
    vistas.push(bytes.length)
    return [{ texto: `https://example.com/${bytes.length}` }]
  }
  const codigos = await codigosDeImagenes([imagen(50), imagen(900), imagen(5_000_000), imagen(1000)], leer)
  assert.deepEqual(vistas, [900, 1000])
  assert.deepEqual(codigos.map((codigo) => codigo.texto), ['https://example.com/900', 'https://example.com/1000'])
})

test('no lee más de seis y una imagen rota no corta las demás', async () => {
  let veces = 0
  const leer = async () => {
    veces += 1
    if (veces === 2) throw new Error('rota')
    return [{ texto: 'x' }]
  }
  assert.equal((await codigosDeImagenes(Array.from({ length: 9 }, () => imagen(900)), leer)).length, 5)
  assert.equal(veces, 6)
  assert.deepEqual(await codigosDeImagenes(undefined, leer), [])
})

test('una foto que subís se mira pese lo que pese, y si no se puede abrir se sabe', async () => {
  const pedidos = []
  const leer = async (bytes, tipo, lados) => {
    pedidos.push([bytes.length, tipo, lados.length > 1])
    return [{ texto: 'https://example.com' }]
  }
  assert.deepEqual(await codigosDeFoto(imagen(9_000_000, 'image/jpeg'), leer), [{ texto: 'https://example.com' }])
  assert.deepEqual(pedidos, [[9_000_000, 'image/jpeg', true]])
  assert.equal(await codigosDeFoto(imagen(900), async () => Promise.reject(new Error('rota'))), null)
})
