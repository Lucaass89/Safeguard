import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { adentroParaVer, enlaceDeAntivirus, fotoParaVer, partirNombre, pesoLegible, vistaDeArchivo } from './vistaArchivo.js'

test('pesoLegible', () => {
  assert.equal(pesoLegible(512), '512 bytes')
  assert.equal(pesoLegible(12_340), '12,3 KB')
  assert.equal(pesoLegible(3_400_000), '3,4 MB')
  assert.equal(pesoLegible(null), '')
})

test('partirNombre separa el final que manda', () => {
  assert.deepEqual(partirNombre('foto.jpg.exe'), { base: 'foto.jpg', final: '.exe' })
  assert.deepEqual(partirNombre('sin-extension'), { base: 'sin-extension', final: '' })
  assert.deepEqual(partirNombre(null), { base: '', final: '' })
})

test('fotoParaVer solo arma fotos comunes, nunca un SVG', () => {
  const bytes = Uint8Array.of(1, 2, 3)
  assert.equal(fotoParaVer({ id: 'png' }, bytes).type, 'image/png')
  assert.equal(fotoParaVer({ id: 'svg' }, bytes), null)
  assert.equal(fotoParaVer({ id: 'png' }, new Uint8Array(0)), null)
})

test('al antivirus va solo la huella', () => {
  const huella = 'a'.repeat(64)
  assert.equal(enlaceDeAntivirus(huella), `https://www.virustotal.com/gui/file/${huella}`)
  assert.equal(enlaceDeAntivirus('factura.pdf'), null)
  assert.equal(enlaceDeAntivirus(null), null)
})

test('lo peligroso de adentro va primero', () => {
  const adentro = [...Array.from({ length: 7 }, (_, i) => ({ nombre: `foto${i}.jpg`, nivel: 'verde' })), { nombre: 'virus.exe', nivel: 'rojo' }]
  const vista = adentroParaVer(adentro)
  assert.equal(vista.visibles[0].nombre, 'virus.exe')
  assert.equal(vista.visibles.length, 6)
  assert.equal(vista.faltan, 2)
})

describe('vistaDeArchivo', () => {
  const archivo = { nombre: 'factura.pdf', tamano: 1200, tipo: 'un programa de Windows', clase: 'programa', esperado: 'un PDF', disfrazado: true, ejecutable: true, adentro: [], huella: 'b'.repeat(64) }

  test('cuenta lo que dice ser y lo que es', () => {
    const vista = vistaDeArchivo({ archivo })
    assert.equal(vista.diceSer, 'un PDF')
    assert.equal(vista.tipo, 'un programa de Windows')
    assert.equal(vista.ejecutable, true)
    assert.equal(vista.peso, '1,2 KB')
  })

  test('sin disfraz no dice nada de más', () => {
    assert.equal(vistaDeArchivo({ archivo: { ...archivo, disfrazado: false } }).diceSer, '')
    assert.equal(vistaDeArchivo({}), null)
  })

  test('de una app muestra su nombre interno', () => {
    assert.equal(vistaDeArchivo({ archivo: { ...archivo, app: { paquete: 'com.robo.app', version: '2.1' } } }).app, 'com.robo.app · versión 2.1')
  })
})
