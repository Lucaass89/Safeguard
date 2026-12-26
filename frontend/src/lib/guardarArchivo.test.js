import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { AVISO_AL_GUARDAR, comoGuardar, direccionParaGuardar, guardarArchivo, VERSION_QUE_GUARDA } from './guardarArchivo.js'

const archivo = { nombre: 'mis datos.json', texto: '{"nombre":"Ana & Cía"}', tipo: 'application/json;charset=utf-8' }

describe('guardar un archivo', () => {
  test('en la web lo baja, en la app vieja lo copia y en la nueva lo guarda Android', () => {
    assert.equal(comoGuardar(0), 'bajar')
    assert.equal(comoGuardar(8), 'copiar')
    assert.equal(comoGuardar(VERSION_QUE_GUARDA), 'app')
  })

  test('en la app vieja, que no puede bajar archivos armados en la página, lo copia', async () => {
    const copiados = []
    const forma = await guardarArchivo(archivo, { version: 8, copiar: async (texto) => copiados.push(texto) > 0, abrir: () => assert.fail() })
    assert.equal(forma, 'copiado')
    assert.deepEqual(copiados, [archivo.texto])
    assert.match(AVISO_AL_GUARDAR[forma], /copiamos/)
    assert.equal(await guardarArchivo(archivo, { version: 8, copiar: async () => false }), 'fallo')
    assert.match(AVISO_AL_GUARDAR.fallo, /compu/)
  })

  test('en la app nueva manda el nombre, el tipo y el texto', async () => {
    const abiertas = []
    assert.equal(await guardarArchivo(archivo, { version: 9, copiar: () => assert.fail(), abrir: (url) => abiertas.push(url) }), 'guardado')
    const direccion = new URL(abiertas[0])
    assert.equal(direccion.protocol, 'safeguard:')
    assert.equal(direccion.searchParams.get('nombre'), archivo.nombre)
    assert.equal(direccion.searchParams.get('tipo'), 'application/json')
    assert.equal(direccion.searchParams.get('texto'), archivo.texto)
    assert.equal(abiertas[0], direccionParaGuardar(archivo))
  })

  test('un archivo demasiado largo para mandárselo a la app se copia', async () => {
    const forma = await guardarArchivo({ ...archivo, texto: 'á'.repeat(200_000) }, { version: 9, copiar: async () => true, abrir: () => assert.fail() })
    assert.equal(forma, 'copiado')
  })
})
