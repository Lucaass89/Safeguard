import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import {
  avisoDeCuidador,
  codigoValido,
  formatoCodigo,
  minutosRestantes,
  normalizarCodigo,
  nuevoCuidador,
  preguntaAlQuitar,
  textoVinculo,
} from './familia.js'

describe('cuidar a un familiar', () => {
  test('limpia el código que escriben', () => {
    assert.equal(normalizarCodigo(' abc-234 '), 'ABC234')
    assert.equal(normalizarCodigo('abc 2345 6789'), 'ABC234')
  })

  test('valida el código', () => {
    assert.equal(codigoValido('ABC-234'), true)
    assert.equal(codigoValido('ABC23'), false)
    assert.equal(codigoValido('ABC10O'), false)
  })

  test('lo muestra en dos partes', () => {
    assert.equal(formatoCodigo('abc234'), 'ABC-234')
    assert.equal(formatoCodigo('ab'), 'AB')
  })

  test('cuenta los minutos que le quedan', () => {
    const ahora = new Date('2026-11-18T10:00:00Z')
    assert.equal(minutosRestantes('2026-11-18T10:29:10Z', ahora), 30)
    assert.equal(minutosRestantes('2026-11-18T09:59:00Z', ahora), 0)
  })

  test('se da cuenta de que alguien ya usó tu código', () => {
    const marta = { rol: 'me_cuida', otro_id: 'marta', nombre: 'Marta' }
    const papa = { rol: 'cuido', otro_id: 'papa', nombre: 'Papá' }
    assert.equal(nuevoCuidador([papa], [papa, marta]), marta)
    assert.equal(nuevoCuidador([], [papa]), null)
    assert.equal(nuevoCuidador([marta], [marta, papa]), null)
    assert.equal(nuevoCuidador([{ ...papa, otro_id: 'marta' }], [marta]), marta)
    assert.match(avisoDeCuidador(marta), /^Listo: ahora te cuida Marta\./)
    assert.match(avisoDeCuidador({ nombre: '' }), /te cuida esa persona\./)
  })

  test('si no se sabía quiénes estaban antes, no inventa que alguien se sumó', () => {
    assert.equal(nuevoCuidador(null, [{ rol: 'me_cuida', otro_id: 'marta' }]), null)
    assert.equal(nuevoCuidador([], null), null)
  })

  test('antes de quitar a alguien dice qué se pierde', () => {
    const cuido = preguntaAlQuitar({ rol: 'cuido', nombre: 'Mamá' })
    assert.equal(cuido.titulo, '¿Dejar de cuidar a Mamá?')
    assert.match(cuido.texto, /No te vamos a avisar más si revisa/)
    const meCuida = preguntaAlQuitar({ rol: 'me_cuida', nombre: '' })
    assert.equal(meCuida.titulo, '¿Quitar a esta persona?')
    assert.match(meCuida.texto, /No le vamos a avisar más si revisás.*código nuevo/)
  })

  test('explica cada vínculo', () => {
    assert.match(textoVinculo({ rol: 'cuido', nombre: 'Mamá' }), /si Mamá revisa algo peligroso/)
    assert.match(textoVinculo({ rol: 'me_cuida', nombre: 'Lucas' }), /^Lucas recibe un aviso/)
    assert.match(textoVinculo({ rol: 'cuido' }), /Alguien/)
  })
})
