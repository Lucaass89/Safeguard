import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { CONSEJOS } from './consejoDelDia.js'
import { EDICION } from './estafasSemana.js'
import { comoLlega, dibujoDeEstafa } from './ojoHoy.js'

describe('ojo hoy', () => {
  test('cada consejo marca en el mensaje todo lo que anota', () => {
    for (const consejo of CONSEJOS) {
      const { marcado } = dibujoDeEstafa(consejo)
      assert.ok(consejo.marcas?.length > 0, consejo.id)
      assert.equal(marcado.notas.length, consejo.marcas.length, consejo.id)
      assert.deepEqual(
        marcado.notas.map((nota) => nota.numero),
        consejo.marcas.map((_, indice) => indice + 1),
        consejo.id,
      )
    }
  })

  test('las notas son cortas para leerlas de un vistazo', () => {
    for (const consejo of CONSEJOS) {
      for (const marca of consejo.marcas) assert.ok(marca.nota.length <= 40, `${consejo.id}: ${marca.nota}`)
    }
  })

  test('el correo se dibuja como correo, el QR como cartel y la llamada como WhatsApp', () => {
    const correo = dibujoDeEstafa(CONSEJOS.find((consejo) => consejo.canal === 'Correo'))
    assert.equal(correo.ejemplo.tipo, 'correo')
    assert.equal(correo.marcado.nombre, 'ARCA')
    assert.equal(dibujoDeEstafa(CONSEJOS.find((consejo) => consejo.canal === 'QR')).ejemplo.tipo, 'cartel')
    const llamada = dibujoDeEstafa({ quien: 'Banco', canal: 'Llamada o WhatsApp', ejemplo: 'Hola' })
    assert.equal(llamada.ejemplo.tipo, 'mensaje')
    assert.equal(llamada.ejemplo.canal, 'WhatsApp')
    assert.equal(dibujoDeEstafa({ quien: 'Correo', canal: 'SMS', ejemplo: 'Hola' }).ejemplo.canal, 'SMS')
  })

  test('sin remitente propio usa quién lo manda', () => {
    const { ejemplo } = dibujoDeEstafa({ quien: 'Mercado Pago', canal: 'WhatsApp', ejemplo: 'Hola' })
    assert.equal(ejemplo.remitente, 'Mercado Pago')
  })

  test('una estafa sin marcas se dibuja igual, sin notas', () => {
    const estafa = { quien: 'Banco', canal: 'WhatsApp', ejemplo: 'Pasame el código que te llegó.' }
    const { ejemplo, marcado } = dibujoDeEstafa(estafa)
    assert.equal(ejemplo.mensaje, estafa.ejemplo)
    assert.equal(marcado.notas.length, 0)
    assert.equal(marcado.mensaje.map((parte) => parte.texto).join(''), estafa.ejemplo)
  })

  test('las marcas de las estafas de la semana están en su mensaje y son cortas', () => {
    for (const estafa of EDICION.estafas) {
      const { marcado } = dibujoDeEstafa(estafa)
      assert.equal(marcado.notas.length, estafa.marcas?.length ?? 0, estafa.id)
      for (const { nota } of marcado.notas) assert.ok(nota.length <= 40, `${estafa.id}: ${nota}`)
    }
  })

  test('dice por dónde llega', () => {
    assert.equal(comoLlega('SMS'), 'Llega por SMS')
    assert.equal(comoLlega('Correo'), 'Llega por correo')
    assert.equal(comoLlega('QR'), 'Aparece en carteles con QR')
    assert.equal(comoLlega('Llamada o WhatsApp'), 'Llega por llamada o WhatsApp')
    assert.equal(comoLlega('Telegram'), 'Llega por telegram')
    assert.equal(comoLlega(''), '')
    assert.equal(comoLlega(undefined), '')
  })
})
