import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { aplanar, MARCA_CORREO, MARCA_ENLACE, oracionEn, tramoOriginal } from './textoPlano.js'

const plano = (texto) => aplanar(texto).plano

describe('aplanar', () => {
  test('saca tildes, mayúsculas y signos de apertura', () => {
    assert.equal(plano('¿Me pasás el CÓDIGO?'), ' me pasas el codigo?')
  })

  test('los enlaces y los correos quedan como una sola marca', () => {
    assert.equal(plano('Entrá a https://banco.com/x?a=1. Escribí a hola@banco.com'), `entra a ${MARCA_ENLACE}. escribi a ${MARCA_CORREO}`)
  })

  test('lee las cifras puestas en lugar de letras y dice qué palabra estaba disfrazada', () => {
    const resultado = aplanar('pasame el c0digo y tu cl4ve')
    assert.equal(resultado.plano, 'pasame el codigo y tu clave')
    assert.deepEqual(resultado.disfrazadas.map((palabra) => palabra.texto), ['codigo', 'clave'])
  })

  test('no toca los montos, las horas ni los modelos con números', () => {
    assert.equal(plano('son $85.000 a las 18:30'), 'son $85,000 a las 18:30')
    assert.deepEqual(aplanar('el turno es en el 4B').disfrazadas, [])
  })

  test('junta las letras separadas para esquivar filtros', () => {
    assert.match(plano('pasame el c ó d i g o'), /codigo/)
    assert.match(plano('pasame el c.ó.d.i.g.o'), /codigo/)
  })

  test('ve las letras de otro alfabeto como latinas', () => {
    assert.equal(plano('tu сlаvе'), 'tu clave')
  })

  test('avisa si hay letras invisibles en el medio de una palabra', () => {
    assert.equal(aplanar('cla\u200bve').invisibles, true)
    assert.equal(plano('cla\u200bve'), 'clave')
    assert.equal(aplanar('clave').invisibles, false)
  })

  test('los emojis compuestos no cuentan como texto escondido', () => {
    assert.equal(aplanar('Feliz cumple 👨‍👩‍👧 ❤️').invisibles, false)
  })

  test('los asteriscos y guiones bajos de WhatsApp no separan las palabras', () => {
    assert.equal(plano('*Tu cuenta* será _bloqueada_'), 'tu cuenta sera bloqueada')
    assert.match(plano('marcá *21*1144445555#'), /\*21\*/)
  })

  test('un renglón suelto sigue la oración y uno en blanco la corta', () => {
    assert.equal(plano('pasame el\ncódigo'), 'pasame el codigo')
    assert.equal(plano('hola\n\nchau'), 'hola\nchau')
  })

  test('el punto de una abreviatura no corta la oración', () => {
    assert.equal(plano('Sr. Gómez, llame'), 'sr gomez, llame')
  })

  test('aguanta textos vacíos', () => {
    for (const vacio of ['', null, undefined]) assert.equal(plano(vacio), '')
  })
})

describe('tramoOriginal', () => {
  test('devuelve el pedazo tal como estaba escrito', () => {
    const texto = 'Hola 👋 pasáme el *CÓDIGO* que te llegó'
    const aplanado = aplanar(texto)
    const inicio = aplanado.plano.indexOf('codigo')
    const tramo = tramoOriginal(aplanado, inicio, inicio + 'codigo'.length)
    assert.equal(texto.slice(tramo.desde, tramo.hasta), 'CÓDIGO')
  })

  test('el pedazo de un enlace es el enlace entero', () => {
    const texto = 'mirá esto https://pagos.top/ya ahora'
    const aplanado = aplanar(texto)
    const inicio = aplanado.plano.indexOf(MARCA_ENLACE)
    const tramo = tramoOriginal(aplanado, inicio, inicio + 1)
    assert.equal(texto.slice(tramo.desde, tramo.hasta), 'https://pagos.top/ya')
  })

  test('fuera del texto no hay tramo', () => {
    assert.equal(tramoOriginal(aplanar('hola'), 9, 12), null)
    assert.equal(tramoOriginal(aplanar(''), 0, 1), null)
  })
})

test('oracionEn encuentra la oración donde cae una posición', () => {
  const texto = 'no te pido nada. pasame el codigo\nchau'
  assert.equal(oracionEn(texto, 20).texto, ' pasame el codigo')
  assert.equal(oracionEn(texto, 3).texto, 'no te pido nada')
  assert.equal(oracionEn(texto, texto.length - 1).texto, 'chau')
})
