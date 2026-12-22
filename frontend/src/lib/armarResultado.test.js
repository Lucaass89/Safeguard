import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { analizar } from './analisis.js'
import { armarResultado } from './armarResultado.js'

const senal = (id, peso, fuerza = 'media', grupo = id) => ({ id, grupo, peso, fuerza, texto: `Motivo ${id}.` })

describe('armarResultado', () => {
  test('sin nada raro da verde y lo dice', () => {
    const resultado = armarResultado({ siNada: 'Nada raro.', contenido: 'pdf', url: 'a.pdf', dominio: 'x' })
    assert.equal(resultado.nivel, 'verde')
    assert.deepEqual(resultado.motivos, ['Nada raro.'])
  })

  test('una nota no tapa que no se encontró nada', () => {
    const resultado = armarResultado({ siNada: 'Nada raro.', notas: [{ id: 'n', texto: 'Ojo con esto.' }], contenido: 'correo', url: 'x', dominio: 'x' })
    assert.deepEqual(resultado.motivos, ['Nada raro.', 'Ojo con esto.'])
    assert.equal(resultado.puntuacion, 0)
  })

  test('lo que no se pudo mirar queda en gris con su explicación', () => {
    const resultado = armarResultado({ siNada: 'Nada raro.', sinMirar: true, notas: [{ id: 'n', texto: 'Tiene contraseña.' }], contenido: 'pdf', url: 'x', dominio: 'x' })
    assert.equal(resultado.nivel, 'gris')
    assert.deepEqual(resultado.motivos, ['Tiene contraseña.'])
  })

  test('suma lo propio y lo del peor enlace', () => {
    const enlace = analizar('http://galicia-validar.xyz/login')
    const resultado = armarResultado({ propias: [senal('a', 30)], enlaces: [enlace], peor: enlace, contenido: 'archivo', url: 'x', dominio: 'x' })
    assert.equal(resultado.nivel, 'rojo')
    assert.equal(resultado.motivos[0], 'Motivo a.')
    assert.ok(resultado.motivos.length > 1)
    assert.equal(resultado.host, enlace.host)
  })

  test('una sola señal media no alcanza para el rojo', () => {
    assert.equal(armarResultado({ propias: [senal('a', 90)], contenido: 'archivo', url: 'x', dominio: 'x' }).nivel, 'amarillo')
    assert.equal(armarResultado({ propias: [senal('a', 90, 'fuerte')], contenido: 'archivo', url: 'x', dominio: 'x' }).nivel, 'rojo')
  })

  test('junta lo que te piden sin repetir', () => {
    const engano = { senales: [], motivos: [], pide: ['clave'], evidencias: [{ desde: 0, hasta: 3, id: 'x', texto: 'y' }] }
    const resultado = armarResultado({ engano, pide: ['clave', 'tarjeta'], siNada: 'Nada.', contenido: 'correo', url: 'x', dominio: 'x', nombre: 'dato extra' })
    assert.deepEqual(resultado.pide, ['clave', 'tarjeta'])
    assert.equal(resultado.evidencias.length, 1)
    assert.equal(resultado.nombre, 'dato extra')
  })
})
