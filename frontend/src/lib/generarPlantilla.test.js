import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import {
  borradorAPlantilla,
  normalizarBorrador,
  pedidoGenerador,
  revisarBorrador,
} from './generarPlantilla.js'

describe('pedidoGenerador', () => {
  test('arma el pedido con canal, tema y dificultad válidos', () => {
    assert.deepEqual(pedidoGenerador({ canal: 'email', tema: 'BANCO', dificultad: 'alto' }), {
      canal: 'email',
      tema: 'BANCO',
      dificultad: 'alto',
    })
  })

  test('rechaza canal o tema inválidos', () => {
    assert.equal(pedidoGenerador({ canal: 'paloma', tema: 'BANCO', dificultad: 'alto' }), null)
    assert.equal(pedidoGenerador({ canal: 'email', tema: 'OVNI', dificultad: 'alto' }), null)
  })

  test('cae a dificultad media si no es válida y suma el área limpia', () => {
    const pedido = pedidoGenerador({ canal: 'sms', tema: 'RRHH', dificultad: 'x', area: '  Depósito <b>  ' })
    assert.equal(pedido.dificultad, 'medio')
    assert.equal(pedido.area, 'Depósito')
  })
})

describe('normalizarBorrador', () => {
  const base = {
    titulo: 'Banco Ceibo — compra que no hiciste',
    asunto_mail: 'Compra de $186.400',
    remitente_falso: 'Banco Ceibo <alertas@ceibo-aviso.com>',
    cuerpo_html: 'Detectamos una compra. Revisala acá: {link}',
    nivel_dificultad: 'alto',
    categoria: 'BANCO',
    lesson: { titulo: 'Cómo darte cuenta', cuerpo: 'Un banco no te apura por correo.' },
  }

  test('deja el remitente sin el correo que venga adentro', () => {
    assert.equal(normalizarBorrador(base).remitente_falso, 'Banco Ceibo')
  })

  test('garantiza que el cuerpo tenga el marcador del enlace', () => {
    const sinLink = normalizarBorrador({ ...base, cuerpo_html: 'Entrá ya a tu cuenta.' })
    assert.ok(sinLink.cuerpo_html.includes('{link}'))
  })

  test('reemplaza enlaces reales por el marcador', () => {
    const conUrl = normalizarBorrador({ ...base, cuerpo_html: 'Entrá a https://banco-falso.com/login ahora' })
    assert.ok(!/https?:\/\//.test(conUrl.cuerpo_html))
    assert.ok(conUrl.cuerpo_html.includes('{link}'))
  })

  test('cae a valores seguros ante nivel o categoría inválidos', () => {
    const r = normalizarBorrador({ ...base, nivel_dificultad: 'imposible', categoria: 'HACKEO' })
    assert.equal(r.nivel_dificultad, 'medio')
    assert.equal(r.categoria, 'BANCO')
  })

  test('descarta la lección incompleta', () => {
    const r = normalizarBorrador({ ...base, lesson: { titulo: 'Solo título' } })
    assert.equal(r.lesson, null)
  })

  test('devuelve null si falta lo esencial', () => {
    assert.equal(normalizarBorrador(null), null)
    assert.equal(normalizarBorrador({ titulo: '', cuerpo_html: '{link}' }), null)
  })

  test('recorta textos muy largos', () => {
    const r = normalizarBorrador({ ...base, titulo: 'a'.repeat(200) })
    assert.ok(r.titulo.length <= 81)
  })
})

test('la plantilla queda con el tema y la dificultad que se eligieron', () => {
  const crudo = { titulo: 'Paquete retenido', cuerpo_html: 'Pagá la tasa: {link}', nivel_dificultad: 'bajo', categoria: 'BANCO' }
  const pedido = pedidoGenerador({ canal: 'sms', tema: 'PAQUETE', dificultad: 'alto' })
  const limpio = normalizarBorrador(crudo, pedido)
  assert.equal(limpio.categoria, 'PAQUETE')
  assert.equal(limpio.nivel_dificultad, 'alto')
  assert.equal(normalizarBorrador({ ...crudo, categoria: undefined, nivel_dificultad: undefined }, pedido).categoria, 'PAQUETE')
})

describe('revisarBorrador', () => {
  const base = {
    titulo: ' Paquete  retenido ',
    asunto_mail: '',
    remitente_falso: 'Rutamax <avisos@rutamax-envios.com>',
    cuerpo_html: 'No pudimos entregar tu pedido: {link}',
    nivel_dificultad: 'medio',
    categoria: 'PAQUETE',
    lesson: null,
  }

  test('ordena lo que se editó y conserva el resto', () => {
    const { borrador, error } = revisarBorrador(base)
    assert.equal(error, null)
    assert.equal(borrador.titulo, 'Paquete retenido')
    assert.equal(borrador.asunto_mail, 'Paquete retenido')
    assert.equal(borrador.remitente_falso, 'Rutamax')
    assert.equal(borrador.categoria, 'PAQUETE')
  })

  test('no deja guardar un mensaje sin el enlace, sin texto o sin título', () => {
    assert.match(revisarBorrador({ ...base, cuerpo_html: 'No pudimos entregar tu pedido.' }).error, /\{link\}/)
    assert.match(revisarBorrador({ ...base, cuerpo_html: ' {link} ' }).error, /mensaje/)
    assert.match(revisarBorrador({ ...base, cuerpo_html: '' }).error, /mensaje/)
    assert.match(revisarBorrador({ ...base, titulo: '  ' }).error, /título/)
    assert.equal(revisarBorrador({ ...base, titulo: '  ' }).borrador, null)
    assert.ok(revisarBorrador(null).error)
  })

  test('una dirección de verdad escrita al editar pasa a ser el enlace de la práctica', () => {
    const { borrador } = revisarBorrador({ ...base, cuerpo_html: 'Entrá a https://banco-real.com/login hoy' })
    assert.equal(borrador.cuerpo_html, 'Entrá a {link} hoy')
  })
})

describe('borradorAPlantilla', () => {
  test('arma la fila con la marca de IA y la lección en metadata', () => {
    const borrador = normalizarBorrador({
      titulo: 'Paquete retenido',
      asunto_mail: 'Tu envío',
      remitente_falso: 'Rutamax',
      cuerpo_html: 'No pudimos entregar tu pedido: {link}',
      nivel_dificultad: 'medio',
      categoria: 'PAQUETE',
      lesson: { titulo: 'Ojo', cuerpo: 'Fijate el remitente.' },
    })
    const fila = borradorAPlantilla(borrador, 'whatsapp', 'org-1')
    assert.equal(fila.organizacion_id, 'org-1')
    assert.equal(fila.canal, 'whatsapp')
    assert.equal(fila.metadata.generada_por_ia, true)
    assert.deepEqual(fila.metadata.lesson, { titulo: 'Ojo', cuerpo: 'Fijate el remitente.' })
    assert.equal(fila.categoria, 'PAQUETE')
  })

  test('canal desconocido cae a email y sin lección no rompe', () => {
    const fila = borradorAPlantilla(
      { titulo: 'x', asunto_mail: 'x', remitente_falso: 'x', cuerpo_html: '{link}', nivel_dificultad: 'bajo', categoria: 'BANCO', lesson: null },
      'humo',
    )
    assert.equal(fila.canal, 'email')
    assert.equal(fila.metadata.lesson, undefined)
    assert.equal(fila.organizacion_id, null)
  })
})
