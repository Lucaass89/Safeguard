import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { analizar } from './analisis.js'
import { partirRemitente } from './carruselEstafas.js'
import {
  CANALES,
  MENSAJES,
  dibujoDelMensaje,
  elegirMensaje,
  fraseDelResultado,
  safelinkDelMensaje,
} from './estafaOReal.js'

describe('¿estafa o real?', () => {
  test('cada mensaje está completo y su id entra en la base', () => {
    const ids = new Set()
    for (const mensaje of MENSAJES) {
      assert.match(mensaje.id, /^[a-z0-9-]{1,80}$/)
      assert.ok(!ids.has(mensaje.id), `id repetido: ${mensaje.id}`)
      ids.add(mensaje.id)
      assert.ok(CANALES[mensaje.canal], `${mensaje.id}: canal desconocido`)
      assert.ok(mensaje.remitente && mensaje.texto, `${mensaje.id}: falta remitente o texto`)
      assert.ok(mensaje.leccion?.titulo && mensaje.leccion?.cuerpo, `${mensaje.id}: falta la lección`)
    }
  })

  test('hay estafas y mensajes reales', () => {
    assert.ok(MENSAJES.some((mensaje) => mensaje.estafa))
    assert.ok(MENSAJES.some((mensaje) => !mensaje.estafa))
  })

  test('SafeLink nunca da Seguro el enlace de una estafa', () => {
    for (const mensaje of MENSAJES.filter((m) => m.estafa)) {
      assert.ok(mensaje.texto.includes(mensaje.enlace), `${mensaje.id}: el enlace no está en el texto`)
      assert.notEqual(analizar(mensaje.enlace).nivel, 'verde', `${mensaje.id}: SafeLink no lo marca`)
    }
  })

  test('los mensajes reales no traen enlaces para tocar', () => {
    for (const mensaje of MENSAJES.filter((m) => !m.estafa)) {
      assert.equal(mensaje.enlace, undefined, mensaje.id)
      assert.doesNotMatch(mensaje.texto, /https?:\/\/|\{link\}/, mensaje.id)
    }
  })

  test('elige uno que no viste y nunca repite el actual', () => {
    const vistos = MENSAJES.slice(1).map((mensaje) => mensaje.id)
    assert.equal(elegirMensaje(vistos, null, () => 0.5).id, MENSAJES[0].id)
    const todos = MENSAJES.map((mensaje) => mensaje.id)
    for (const azar of [0, 0.5, 0.99]) {
      assert.notEqual(elegirMensaje(todos, MENSAJES[0].id, () => azar).id, MENSAJES[0].id)
    }
  })

  test('cada correo muestra la dirección de quien lo manda, sea estafa o real', () => {
    for (const mensaje of MENSAJES.filter((m) => m.canal === 'email')) {
      const { nombre, direccion } = partirRemitente(mensaje.remitente)
      assert.ok(nombre, `${mensaje.id}: falta el nombre`)
      assert.match(direccion, /^[a-z0-9.-]+@[a-z0-9.-]+\.[a-z]{2,}$/, mensaje.id)
    }
  })

  test('cada marca está en el mensaje y ninguna se pisa con otra', () => {
    for (const mensaje of MENSAJES) {
      assert.ok(mensaje.marcas?.length >= 2, `${mensaje.id}: faltan marcas`)
      const { marcado } = dibujoDelMensaje(mensaje, true)
      assert.equal(marcado.notas.length, mensaje.marcas.length, `${mensaje.id}: alguna marca no aparece`)
      assert.deepEqual(
        marcado.notas.map((nota) => nota.numero),
        mensaje.marcas.map((_, indice) => indice + 1),
        mensaje.id,
      )
    }
  })

  test('las estafas se marcan en rojo y los mensajes reales en verde', () => {
    for (const mensaje of MENSAJES) {
      const tonos = new Set(dibujoDelMensaje(mensaje, true).marcado.notas.map((nota) => nota.tono))
      assert.deepEqual([...tonos], [mensaje.estafa ? 'rojo' : 'verde'], mensaje.id)
    }
  })

  test('antes de responder el mensaje se ve sin marcas', () => {
    for (const mensaje of MENSAJES) {
      const { ejemplo, marcado } = dibujoDelMensaje(mensaje)
      assert.equal(marcado.notas.length, 0, mensaje.id)
      assert.equal(ejemplo.tipo, mensaje.canal === 'email' ? 'correo' : 'mensaje', mensaje.id)
      assert.equal(ejemplo.canal, CANALES[mensaje.canal], mensaje.id)
      const texto = marcado.mensaje.map((parte) => parte.texto).join('')
      assert.equal(texto, mensaje.texto, mensaje.id)
    }
  })

  test('la frase del resultado dice qué era y si acertaste', () => {
    assert.equal(fraseDelResultado(true, true), 'Bien visto: era una estafa.')
    assert.equal(fraseDelResultado(true, false), 'Era una estafa.')
    assert.equal(fraseDelResultado(false, true), 'Bien visto: era real.')
    assert.equal(fraseDelResultado(false, false), 'Era real.')
  })

  test('SafeLink explica el enlace de cada estafa y no hay nada que revisar en un mensaje real', () => {
    const banco = safelinkDelMensaje(MENSAJES.find((m) => m.id === 'bna-clave'))
    assert.equal(banco.enlace, 'bna-acceso.com/clave')
    assert.equal(banco.clave, 'peligroso')
    assert.match(banco.motivo, /Banco Nación/)
    const corto = safelinkDelMensaje(MENSAJES.find((m) => m.id === 'oca-envio'))
    assert.equal(corto.clave, 'sin_verificar')
    assert.match(corto.motivo, /acortador/)
    for (const mensaje of MENSAJES.filter((m) => m.estafa)) {
      const safelink = safelinkDelMensaje(mensaje)
      assert.notEqual(safelink.clave, 'seguro', mensaje.id)
      assert.ok(safelink.motivo, `${mensaje.id}: falta el motivo`)
    }
    for (const mensaje of MENSAJES.filter((m) => !m.estafa)) {
      assert.equal(safelinkDelMensaje(mensaje), null, mensaje.id)
    }
  })
})
